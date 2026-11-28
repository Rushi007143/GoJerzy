import request from 'supertest'
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest'
import type { Db } from '../src/db/pool.js'
import { REFERENCE_PATTERN } from '../src/lib/reference.js'
import { ADMIN, flush, futureDate, makeApp, resetData, sent, setupDb, validBooking } from './helpers.js'

let db: Db
let app: ReturnType<typeof makeApp>

beforeAll(async () => {
  db = await setupDb()
  app = makeApp(db)
})
beforeEach(() => resetData(db))
afterAll(() => db.end())

const login = async () => {
  const res = await request(app).post('/api/admin/auth/login').send({ email: ADMIN.email, password: ADMIN.password })
  expect(res.status).toBe(200)
  return res.body.token as string
}

describe('health and basics', () => {
  it('reports database health', async () => {
    const res = await request(app).get('/api/health')
    expect(res.status).toBe(200)
    expect(res.body).toEqual({ status: 'ok', database: 'up' })
  })
  it('returns JSON 404 for unknown routes', async () => {
    const res = await request(app).get('/api/nope')
    expect(res.status).toBe(404)
    expect(res.body.error).toBeDefined()
  })
  it('rejects malformed JSON', async () => {
    const res = await request(app).post('/api/bookings').set('Content-Type', 'application/json').send('{"bad json')
    expect(res.status).toBe(400)
  })
  it('allows configured origins only', async () => {
    const ok = await request(app).get('/api/health').set('Origin', 'https://www.gojerzy.com')
    expect(ok.headers['access-control-allow-origin']).toBe('https://www.gojerzy.com')
    const bad = await request(app).get('/api/health').set('Origin', 'https://evil.example')
    expect(bad.headers['access-control-allow-origin']).toBeUndefined()
  })
  it('sets security headers and hides Express', async () => {
    const res = await request(app).get('/api/health')
    expect(res.headers['x-powered-by']).toBeUndefined()
    expect(res.headers['x-content-type-options']).toBe('nosniff')
  })
})

describe('POST /api/bookings', () => {
  it('creates a booking request with a reference and history', async () => {
    const res = await request(app).post('/api/bookings').send(validBooking())
    expect(res.status).toBe(201)
    expect(res.body.reference).toMatch(REFERENCE_PATTERN)
    expect(res.body.status).toBe('new')

    const { rows } = await db.query('SELECT * FROM bookings')
    expect(rows).toHaveLength(1)
    expect(rows[0]).toMatchObject({ customer_email: 'maria@example.com', flight_number: 'UA 1234', adults: 2, children: 1, luggage: 3, status: 'new' })
    const history = await db.query('SELECT * FROM booking_status_history')
    expect(history.rows[0]).toMatchObject({ from_status: null, to_status: 'new' })
  })

  it('emails the business and the customer, escaping user input', async () => {
    const res = await request(app).post('/api/bookings').send(validBooking())
    await flush()
    expect(sent.map((m) => m.to).sort()).toEqual(['bookings@gojerzy.test', 'maria@example.com'])
    const business = sent.find((m) => m.to === 'bookings@gojerzy.test')!
    expect(business.subject).toContain(res.body.reference)
    expect(business.replyTo).toBe('maria@example.com')
    expect(business.html).toContain('&lt;please&gt;')
    expect(business.html).not.toContain('<please>')
    const ack = sent.find((m) => m.to === 'maria@example.com')!
    expect(ack.text).toMatch(/not confirmed/i)
  })

  it('returns field errors for missing and invalid fields', async () => {
    const res = await request(app)
      .post('/api/bookings')
      .send({ ...validBooking(), pickupAddress: '', email: 'nope', adults: 0, pickupTime: '25:00' })
    expect(res.status).toBe(400)
    expect(Object.keys(res.body.fieldErrors)).toEqual(expect.arrayContaining(['pickupAddress', 'email', 'adults', 'pickupTime']))
    expect((await db.query('SELECT count(*) AS n FROM bookings')).rows[0].n).toBe(0)
  })

  it('rejects pickups in the past', async () => {
    const res = await request(app)
      .post('/api/bookings')
      .send({ ...validBooking(), pickupDate: '2020-01-01' })
    expect(res.status).toBe(400)
    expect(res.body.fieldErrors.pickupDate).toMatch(/future/)
  })

  it('rejects impossible dates', async () => {
    const res = await request(app)
      .post('/api/bookings')
      .send({ ...validBooking(), pickupDate: '2031-02-30' })
    expect(res.status).toBe(400)
    expect(res.body.fieldErrors.pickupDate).toBeDefined()
  })

  it('requires a later return for round trips', async () => {
    const missing = await request(app)
      .post('/api/bookings')
      .send({ ...validBooking(), tripType: 'round_trip' })
    expect(missing.status).toBe(400)
    expect(missing.body.fieldErrors.returnDate).toBeDefined()

    const ok = await request(app)
      .post('/api/bookings')
      .send({ ...validBooking(), tripType: 'round_trip', returnDate: futureDate(14), returnTime: '18:00' })
    expect(ok.status).toBe(201)
  })

  it('drops return fields on one-way trips', async () => {
    await request(app)
      .post('/api/bookings')
      .send({ ...validBooking(), returnDate: futureDate(14), returnTime: '18:00' })
      .expect(201)
    const { rows } = await db.query('SELECT return_date, return_time FROM bookings')
    expect(rows[0]).toEqual({ return_date: null, return_time: null })
  })

  it('rejects the spam trap and unknown service types', async () => {
    expect(
      (
        await request(app)
          .post('/api/bookings')
          .send({ ...validBooking(), company: 'Acme bots' })
      ).status,
    ).toBe(400)
    expect(
      (
        await request(app)
          .post('/api/bookings')
          .send({ ...validBooking(), serviceType: 'helicopter' })
      ).status,
    ).toBe(400)
    expect((await db.query('SELECT count(*) AS n FROM bookings')).rows[0].n).toBe(0)
  })

  it('stores tour requests', async () => {
    const res = await request(app)
      .post('/api/bookings')
      .send({ ...validBooking(), serviceType: 'private_tour', tourSlug: 'princeton' })
    expect(res.status).toBe(201)
    expect((await db.query('SELECT tour_slug FROM bookings')).rows[0].tour_slug).toBe('princeton')
  })
})

describe('POST /api/contact', () => {
  it('stores a message and notifies the business', async () => {
    const res = await request(app)
      .post('/api/contact')
      .send({ name: 'Sam Lee', email: 'sam@example.com', phone: '', subject: 'A private tour', message: 'Do you go to Cape May in summer?' })
    expect(res.status).toBe(201)
    await flush()
    expect((await db.query('SELECT * FROM contact_messages')).rows[0]).toMatchObject({ name: 'Sam Lee', phone: null, is_read: false })
    expect(sent[0].to).toBe('bookings@gojerzy.test')
  })
  it('validates input', async () => {
    const res = await request(app).post('/api/contact').send({ name: 'S', email: 'x', subject: '', message: 'short' })
    expect(res.status).toBe(400)
    expect(Object.keys(res.body.fieldErrors).sort()).toEqual(['email', 'message', 'name', 'subject'])
  })
})

describe('public settings and tours', () => {
  it('returns nulls until settings are saved', async () => {
    const res = await request(app).get('/api/public/settings')
    expect(res.status).toBe(200)
    expect(res.body.contact).toEqual({ phone: null, whatsapp: null, email: null, hours: null })
    expect(res.body.policies.cancellation).toBeNull()
  })
  it('lists seeded tours without prices', async () => {
    const res = await request(app).get('/api/public/tours')
    // 14 original destinations + 23 added by migration 004.
    expect(res.body.tours.length).toBe(37)
    expect(res.body.tours.every((t: { startingPriceCents: number | null }) => t.startingPriceCents === null)).toBe(true)
  })
})

describe('admin authentication', () => {
  it('rejects wrong credentials with the same message', async () => {
    const wrongPw = await request(app).post('/api/admin/auth/login').send({ email: ADMIN.email, password: 'wrong password' })
    const noUser = await request(app).post('/api/admin/auth/login').send({ email: 'nobody@x.test', password: 'wrong password' })
    expect(wrongPw.status).toBe(401)
    expect(noUser.status).toBe(401)
    expect(wrongPw.body.error).toBe(noUser.body.error)
  })
  it('protects admin routes', async () => {
    expect((await request(app).get('/api/admin/bookings')).status).toBe(401)
    expect((await request(app).get('/api/admin/bookings').set('Authorization', 'Bearer not-a-token')).status).toBe(401)
  })
  it('accepts a valid token, case-insensitive email', async () => {
    const res = await request(app).post('/api/admin/auth/login').send({ email: ADMIN.email.toUpperCase(), password: ADMIN.password })
    expect(res.status).toBe(200)
    const me = await request(app).get('/api/admin/auth/me').set('Authorization', `Bearer ${res.body.token}`)
    expect(me.body.user.email).toBe(ADMIN.email)
  })
  it('changes the password', async () => {
    const token = await login()
    const auth = { Authorization: `Bearer ${token}` }
    expect((await request(app).post('/api/admin/auth/password').set(auth).send({ currentPassword: 'nope', newPassword: 'another long password' })).status).toBe(
      400,
    )
    expect((await request(app).post('/api/admin/auth/password').set(auth).send({ currentPassword: ADMIN.password, newPassword: 'short' })).status).toBe(400)
    expect(
      (await request(app).post('/api/admin/auth/password').set(auth).send({ currentPassword: ADMIN.password, newPassword: 'a brand new long password' }))
        .status,
    ).toBe(200)
    expect((await request(app).post('/api/admin/auth/login').send({ email: ADMIN.email, password: 'a brand new long password' })).status).toBe(200)
    await request(app)
      .post('/api/admin/auth/password')
      .set(auth)
      .send({ currentPassword: 'a brand new long password', newPassword: ADMIN.password })
      .expect(200)
  })
})

describe('admin booking management', () => {
  it('lists, searches, filters and updates bookings with history', async () => {
    const token = await login()
    const auth = { Authorization: `Bearer ${token}` }
    const a = await request(app).post('/api/bookings').send(validBooking())
    await request(app)
      .post('/api/bookings')
      .send({ ...validBooking(), fullName: 'John Park', email: 'john@example.com' })

    const all = await request(app).get('/api/admin/bookings').set(auth)
    expect(all.body.total).toBe(2)

    const search = await request(app).get('/api/admin/bookings').query({ search: a.body.reference }).set(auth)
    expect(search.body.bookings).toHaveLength(1)
    expect(search.body.bookings[0].customerName).toBe('Maria Lopez')

    const id = search.body.bookings[0].id
    const upd = await request(app)
      .patch(`/api/admin/bookings/${id}`)
      .set(auth)
      .send({ status: 'confirmed', note: 'Fare agreed by phone', adminNotes: 'Driver: Ali' })
    expect(upd.status).toBe(200)
    expect(upd.body.booking).toMatchObject({ status: 'confirmed', adminNotes: 'Driver: Ali', pickupTime: '06:30' })
    expect(upd.body.history[0]).toMatchObject({ fromStatus: 'new', toStatus: 'confirmed', note: 'Fare agreed by phone', changedBy: ADMIN.email })

    const confirmed = await request(app).get('/api/admin/bookings').query({ status: 'confirmed' }).set(auth)
    expect(confirmed.body.total).toBe(1)

    const stats = await request(app).get('/api/admin/stats').set(auth)
    expect(stats.body.byStatus).toMatchObject({ new: 1, confirmed: 1, pending: 0 })
    expect(stats.body.newToday).toBe(2)
    expect(stats.body.upcoming).toHaveLength(2)
  })
  it('validates status updates and unknown ids', async () => {
    const token = await login()
    const auth = { Authorization: `Bearer ${token}` }
    const res = await request(app).post('/api/bookings').send(validBooking())
    const { rows } = await db.query('SELECT id FROM bookings WHERE reference = $1', [res.body.reference])
    expect((await request(app).patch(`/api/admin/bookings/${rows[0].id}`).set(auth).send({ status: 'teleported' })).status).toBe(400)
    expect((await request(app).patch(`/api/admin/bookings/${rows[0].id}`).set(auth).send({})).status).toBe(400)
    expect((await request(app).get('/api/admin/bookings/99999').set(auth)).status).toBe(404)
    expect((await request(app).get('/api/admin/bookings/abc').set(auth)).status).toBe(404)
  })
  it('treats search text literally', async () => {
    const token = await login()
    await request(app).post('/api/bookings').send(validBooking())
    const res = await request(app).get('/api/admin/bookings').query({ search: '%' }).set('Authorization', `Bearer ${token}`)
    expect(res.body.total).toBe(0)
  })
})

describe('admin messages, tours and settings', () => {
  it('marks messages read', async () => {
    const token = await login()
    const auth = { Authorization: `Bearer ${token}` }
    await request(app).post('/api/contact').send({ name: 'Sam Lee', email: 'sam@example.com', subject: 'Hello', message: 'A question about luggage space' })
    const list = await request(app).get('/api/admin/messages?unread=true').set(auth)
    expect(list.body.messages).toHaveLength(1)
    await request(app).patch(`/api/admin/messages/${list.body.messages[0].id}`).set(auth).send({ isRead: true }).expect(200)
    expect((await request(app).get('/api/admin/messages?unread=true').set(auth)).body.messages).toHaveLength(0)
  })

  it('creates, updates and deletes tours; hidden tours are not public', async () => {
    const token = await login()
    const auth = { Authorization: `Bearer ${token}` }
    const tour = {
      slug: 'sandy-hook',
      name: 'Sandy Hook',
      region: 'new-jersey',
      summary: 'Beaches and a historic lighthouse',
      duration: 'Full day',
      startingPriceCents: 45000,
      priceNote: null,
      imageUrl: null,
      isActive: true,
      isFeatured: false,
      sortOrder: 200,
    }
    const created = await request(app).post('/api/admin/tours').set(auth).send(tour)
    expect(created.status).toBe(201)
    expect((await request(app).post('/api/admin/tours').set(auth).send(tour)).status).toBe(409)
    expect(
      (
        await request(app)
          .post('/api/admin/tours')
          .set(auth)
          .send({ ...tour, slug: 'Bad Slug!' })
      ).status,
    ).toBe(400)
    expect(
      (
        await request(app)
          .post('/api/admin/tours')
          .set(auth)
          .send({ ...tour, slug: 'x-tour', imageUrl: 'javascript:alert(1)' })
      ).status,
    ).toBe(400)

    await request(app)
      .put(`/api/admin/tours/${created.body.tour.id}`)
      .set(auth)
      .send({ ...tour, isActive: false })
      .expect(200)
    const pub = await request(app).get('/api/public/tours')
    expect(pub.body.tours.find((t: { slug: string }) => t.slug === 'sandy-hook')).toBeUndefined()

    await request(app).delete(`/api/admin/tours/${created.body.tour.id}`).set(auth).expect(200)
    expect((await request(app).delete(`/api/admin/tours/${created.body.tour.id}`).set(auth)).status).toBe(404)
  })

  it('saves settings and exposes only public values', async () => {
    const token = await login()
    const auth = { Authorization: `Bearer ${token}` }
    const body = {
      contact: { phone: '+1 201 555 0100', whatsapp: '+1 (201) 555-0100', email: 'hello@gojerzy.com', hours: 'Daily 5am–11pm' },
      policies: {
        cancellation: 'Free cancellation up to 24 hours before pickup.',
        changes: '',
        flightDelays: '',
        payment: 'Cash or card',
        luggage: '',
        childSeats: '',
      },
    }
    const saved = await request(app).put('/api/admin/settings').set(auth).send(body)
    expect(saved.status).toBe(200)
    expect(saved.body.contact.whatsapp).toBe('12015550100')
    const pub = await request(app).get('/api/public/settings')
    expect(pub.body.contact).toEqual({ phone: '+1 201 555 0100', whatsapp: '12015550100', email: 'hello@gojerzy.com', hours: 'Daily 5am–11pm' })
    expect(pub.body.policies).toMatchObject({ cancellation: 'Free cancellation up to 24 hours before pickup.', changes: null, payment: 'Cash or card' })
    expect(
      (
        await request(app)
          .put('/api/admin/settings')
          .set(auth)
          .send({ ...body, contact: { ...body.contact, email: 'not-email' } })
      ).status,
    ).toBe(400)
  })
})

describe('rate limiting', () => {
  it('limits repeated failed sign-ins', async () => {
    const limited = makeApp(db, true)
    let last = 0
    for (let i = 0; i < 11; i++) {
      last = (await request(limited).post('/api/admin/auth/login').send({ email: ADMIN.email, password: 'wrong password' })).status
    }
    expect(last).toBe(429)
  })
})
