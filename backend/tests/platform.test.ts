/**
 * One SUV, two services: local rides and private travel share one schedule.
 * Covers v2 booking types, the availability engine (buffers, multi-day trips,
 * manual blocks, simultaneous confirmations), quotes, pricing, destinations,
 * experiences and photo uploads.
 */
import request from 'supertest'
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest'
import type { Db } from '../src/db/pool.js'
import { addMinutesLocal } from '../src/services/availability.js'
import { ADMIN, flush, futureDate, makeApp, resetData, sent, setupDb, validBooking } from './helpers.js'

let db: Db
let app: ReturnType<typeof makeApp>
let auth: { Authorization: string }

beforeAll(async () => {
  db = await setupDb()
  app = makeApp(db)
  const res = await request(app).post('/api/admin/auth/login').send({ email: ADMIN.email, password: ADMIN.password })
  auth = { Authorization: `Bearer ${res.body.token}` }
})
beforeEach(() => resetData(db))
afterAll(() => db.end())

const localRide = (over: Record<string, unknown> = {}) => ({
  bookingType: 'local_ride',
  pickupAddress: 'Grove Street PATH, Jersey City, NJ',
  dropoffAddress: 'Hoboken Terminal, Hoboken, NJ',
  pickupDate: futureDate(10),
  pickupTime: '10:00',
  adults: 2,
  children: 0,
  luggage: 0,
  fullName: 'Sam Rivera',
  phone: '201-555-0199',
  ...over,
})

const submit = (body: Record<string, unknown>) => request(app).post('/api/bookings').send(body)

/** Creates a request and returns its admin id. */
async function create(body: Record<string, unknown>) {
  const res = await submit(body)
  expect(res.status, JSON.stringify(res.body)).toBe(201)
  const { rows } = await db.query<{ id: number }>('SELECT id FROM bookings WHERE reference = $1', [res.body.reference])
  return rows[0].id
}
const setStatus = (id: number, status: string, extra: Record<string, unknown> = {}) =>
  request(app)
    .patch(`/api/admin/bookings/${id}`)
    .set(auth)
    .send({ status, ...extra })

describe('v2 booking types', () => {
  it('accepts a local ride without an email and stores it as a pending request', async () => {
    const res = await submit(localRide({ additionalStops: ['Newport Centre Mall'], routeDistanceMiles: 3.2, routeDurationMinutes: 14 }))
    expect(res.status).toBe(201)
    expect(res.body.category).toBe('local_ride')
    expect(res.body.status).toBe('new')
    const id = (await db.query('SELECT id FROM bookings')).rows[0].id
    const detail = await request(app).get(`/api/admin/bookings/${id}`).set(auth)
    expect(detail.body.booking).toMatchObject({
      bookingType: 'local_ride',
      category: 'local_ride',
      customerEmail: null,
      additionalStops: ['Newport Centre Mall'],
      routeDistanceMiles: 3.2,
      routeDurationMinutes: 14,
      fareEstimateCents: null,
    })
    // Requests are on the calendar but do not hold the SUV until confirmed.
    expect(detail.body.reservations).toHaveLength(1)
    expect(detail.body.reservations[0]).toMatchObject({ active: false, label: 'Trip' })
    await flush()
    expect(sent.map((m) => m.to)).toEqual(['bookings@gojerzy.test'])
  })

  it('validates type-specific fields', async () => {
    expect((await submit(localRide({ dropoffAddress: '' }))).body.fieldErrors.dropoffAddress).toBeTruthy()
    expect((await submit(localRide({ bookingType: 'multi_day', tripDays: 1 }))).body.fieldErrors.tripDays).toBeTruthy()
    expect((await submit(localRide({ bookingType: 'custom_itinerary' }))).body.fieldErrors.itinerary).toBeTruthy()
    expect((await submit(localRide({ bookingType: 'teleport' }))).status).toBe(400)
    expect((await submit(localRide({ airportDirection: 'pickup' }))).body.fieldErrors.airportDirection).toBeTruthy()
  })

  it('maps v1 payloads (service types, family van) onto the new categories', async () => {
    const id = await create({ ...validBooking(), serviceType: 'private_tour', tourSlug: 'princeton', vehiclePreference: 'family_van' })
    const { body } = await request(app).get(`/api/admin/bookings/${id}`).set(auth)
    expect(body.booking).toMatchObject({
      bookingType: 'day_trip',
      category: 'day_trip',
      durationType: 'full_day',
      vehiclePreference: 'suv',
      destinations: ['princeton'],
    })
    expect(body.reservations[0].endsAt).toBe(addMinutesLocal(`${body.booking.pickupDate}T06:30`, 600))
  })

  it('saves a custom itinerary day by day', async () => {
    const date = futureDate(20)
    const id = await create({
      ...localRide(),
      bookingType: 'custom_itinerary',
      dropoffAddress: null,
      pickupDate: date,
      pickupTime: '08:30',
      interests: ['history', 'food'],
      travelPace: 'balanced',
      itinerary: {
        days: [
          {
            dayNumber: 1,
            title: 'Philadelphia',
            startTime: '08:30',
            stops: [
              { kind: 'pickup', name: 'Jersey City' },
              {
                kind: 'destination',
                name: 'Independence National Historical Park',
                destinationSlug: 'philadelphia',
                durationMinutes: 180,
                travelMinutesBefore: 100,
              },
              { kind: 'meal', name: 'Lunch', durationMinutes: 60 },
            ],
          },
          { dayNumber: 2, title: 'Return', stops: [{ kind: 'dropoff', name: 'Jersey City', travelMinutesBefore: 100 }] },
        ],
      },
    })
    const { body } = await request(app).get(`/api/admin/bookings/${id}`).set(auth)
    expect(body.booking).toMatchObject({
      category: 'custom_trip',
      tripDays: 2,
      endDate: futureDate(21),
      dropoffAddress: 'Return to starting point',
      interests: ['history', 'food'],
    })
    expect(body.itinerary.days.map((d: { title: string }) => d.title)).toEqual(['Philadelphia', 'Return'])
    expect(body.itinerary.days[0].stops.map((s: { name: string }) => s.name)).toEqual(['Jersey City', 'Independence National Historical Park', 'Lunch'])
    expect(body.reservations[0]).toMatchObject({ startsAt: `${date}T08:30`, endsAt: `${futureDate(21)}T20:00` })
  })

  it('emails the customer only when they gave an email', async () => {
    await create(localRide({ email: 'sam@example.com', pickupTime: '15:00' }))
    await flush()
    expect(sent.map((m) => m.to).sort()).toEqual(['bookings@gojerzy.test', 'sam@example.com'])
  })
})

describe('shared SUV availability', () => {
  it('blocks requests that overlap a confirmed booking, including buffers', async () => {
    const a = await create(localRide())
    expect((await setStatus(a, 'confirmed')).status).toBe(200)

    // 10:00–11:00 + 30 min buffers holds 09:30–11:30.
    const overlap = await submit(localRide({ pickupTime: '10:30' }))
    expect(overlap.status).toBe(409)
    expect(overlap.body.busy[0]).toEqual({ start: `${futureDate(10)}T09:30`, end: `${futureDate(10)}T11:30` })
    expect(overlap.body.error).not.toMatch(/Sam|Rivera|GJ-/)
    expect((await submit(localRide({ pickupTime: '11:45' }))).status).toBe(409)
    expect((await submit(localRide({ pickupTime: '12:00' }))).status).toBe(201)
    expect((await submit(localRide({ pickupTime: '08:30' }))).status).toBe(409)
    expect((await submit(localRide({ pickupTime: '08:00' }))).status).toBe(201)
  })

  it('lets requests overlap each other until one is confirmed', async () => {
    const a = await create(localRide({ pickupTime: '14:00' }))
    const b = await create(localRide({ pickupTime: '14:15' }))
    expect((await setStatus(a, 'confirmed')).status).toBe(200)
    const res = await setStatus(b, 'confirmed')
    expect(res.status).toBe(409)
    expect(res.body.conflicts).toHaveLength(1)
    expect((await db.query('SELECT status FROM bookings WHERE id = $1', [b])).rows[0].status).toBe('new')
  })

  it('confirms only one of two simultaneous overlapping confirmations', async () => {
    const ids = await Promise.all([
      create(localRide({ pickupTime: '16:00' })),
      create(localRide({ pickupTime: '16:20' })),
      create(localRide({ pickupTime: '16:40' })),
    ])
    const results = await Promise.all(ids.map((id) => setStatus(id, 'confirmed')))
    expect(results.map((r) => r.status).sort()).toEqual([200, 409, 409])
    const confirmed = await db.query(`SELECT count(*)::int AS n FROM bookings WHERE status = 'confirmed'`)
    expect(confirmed.rows[0].n).toBe(1)
    const active = await db.query('SELECT count(*)::int AS n FROM vehicle_schedule WHERE active')
    expect(active.rows[0].n).toBe(1)
  })

  it('the database itself refuses overlapping active reservations', async () => {
    const a = await create(localRide())
    const b = await create(localRide({ pickupTime: '10:15' }))
    await db.query('UPDATE vehicle_schedule SET active = true WHERE booking_id = $1', [a])
    await expect(db.query('UPDATE vehicle_schedule SET active = true WHERE booking_id = $1', [b])).rejects.toMatchObject({ code: '23P01' })
  })

  it('holds the SUV for every day of a multi-day trip plus rest time', async () => {
    const d = futureDate(30)
    const trip = await create({
      ...localRide(),
      bookingType: 'two_day',
      dropoffAddress: null,
      pickupDate: d,
      pickupTime: '09:00',
      destinations: ['hudson-valley'],
    })
    expect((await setStatus(trip, 'confirmed')).status).toBe(200)
    expect((await submit(localRide({ pickupDate: futureDate(31), pickupTime: '12:00' }))).status).toBe(409)
    // Trip ends 20:00 on day 2; buffer 30 min + 10 h rest → free from 06:30 on day 3 (ride buffer starts 30 min earlier).
    expect((await submit(localRide({ pickupDate: futureDate(32), pickupTime: '06:30' }))).status).toBe(409)
    expect((await submit(localRide({ pickupDate: futureDate(32), pickupTime: '07:00' }))).status).toBe(201)
  })

  it('half-day trips hold the SUV for the configured hours', async () => {
    const id = await create({ ...localRide(), bookingType: 'day_trip', durationType: 'half_day', dropoffAddress: null, pickupTime: '09:00' })
    const { body } = await request(app).get(`/api/admin/bookings/${id}`).set(auth)
    expect(body.reservations[0]).toMatchObject({ label: 'Half day', endsAt: `${futureDate(10)}T14:00` })
  })

  it('maintenance and personal blocks make the SUV unavailable', async () => {
    const day = futureDate(12)
    const block = await request(app)
      .post('/api/admin/schedule/blocks')
      .set(auth)
      .send({ kind: 'maintenance', startsAt: `${day}T08:00`, endsAt: `${day}T12:00`, note: 'Oil change' })
    expect(block.status).toBe(201)
    expect((await submit(localRide({ pickupDate: day, pickupTime: '11:00' }))).status).toBe(409)
    const pending = await create(localRide({ pickupDate: day, pickupTime: '13:00' }))
    expect((await setStatus(pending, 'confirmed')).status).toBe(200)
    // A new block may not overlap a confirmed booking.
    expect(
      (
        await request(app)
          .post('/api/admin/schedule/blocks')
          .set(auth)
          .send({ kind: 'personal', startsAt: `${day}T13:30`, endsAt: `${day}T15:00` })
      ).status,
    ).toBe(409)
    await request(app).delete(`/api/admin/schedule/blocks/${block.body.id}`).set(auth).expect(200)
    expect((await submit(localRide({ pickupDate: day, pickupTime: '09:00' }))).status).toBe(201)
    expect((await request(app).delete(`/api/admin/schedule/blocks/${block.body.id}`).set(auth)).status).toBe(404)
  })

  it('cancelling or declining frees the time, with a reason and optional email', async () => {
    const a = await create(localRide({ email: 'sam@example.com' }))
    const b = await create(localRide({ pickupTime: '10:30' }))
    await setStatus(a, 'confirmed').expect(200)
    expect((await setStatus(b, 'confirmed')).status).toBe(409)
    sent.length = 0
    const cancelled = await setStatus(a, 'cancelled', { reason: 'Customer changed plans', notifyCustomer: true })
    expect(cancelled.body.emailed).toBe(true)
    expect(cancelled.body.booking.statusReason).toBe('Customer changed plans')
    expect(sent[0].to).toBe('sam@example.com')
    expect(sent[0].text).toContain('Customer changed plans')
    expect((await setStatus(b, 'confirmed')).status).toBe(200)

    const c = await create(localRide({ pickupTime: '18:00' }))
    const declined = await setStatus(c, 'declined', { reason: 'Already booked' })
    expect(declined.status).toBe(200)
    expect(declined.body.emailed).toBe(false)
  })

  it('lets the owner adjust reservation times, checked against other bookings', async () => {
    const a = await create(localRide())
    const b = await create(localRide({ pickupTime: '13:00' }))
    await setStatus(a, 'confirmed').expect(200)
    await setStatus(b, 'confirmed').expect(200)
    const day = futureDate(10)
    const clash = await request(app)
      .put(`/api/admin/bookings/${a}/reservations`)
      .set(auth)
      .send({ windows: [{ startsAt: `${day}T10:00`, endsAt: `${day}T12:45` }] })
    expect(clash.status).toBe(409)
    const ok = await request(app)
      .put(`/api/admin/bookings/${a}/reservations`)
      .set(auth)
      .send({ windows: [{ label: 'Trip', startsAt: `${day}T10:00`, endsAt: `${day}T11:45` }] })
    expect(ok.status).toBe(200)
    expect(ok.body.reservations[0]).toMatchObject({ endsAt: `${day}T11:45`, blockedUntil: `${day}T12:15`, active: true })
    expect(ok.body.history[0].eventType).toBe('reservation')
    expect(
      (
        await request(app)
          .put(`/api/admin/bookings/${a}/reservations`)
          .set(auth)
          .send({ windows: [{ startsAt: `${day}T12:00`, endsAt: `${day}T11:00` }] })
      ).status,
    ).toBe(400)
  })

  it('publishes busy times without details, and can be switched off', async () => {
    const a = await create(localRide())
    const b = await create(localRide({ pickupTime: '12:00' }))
    await setStatus(a, 'confirmed').expect(200)
    await setStatus(b, 'confirmed').expect(200)
    await create(localRide({ pickupTime: '18:00' })) // pending: not shown
    const day = futureDate(10)
    const res = await request(app).get(`/api/public/availability?from=${day}&to=${day}`)
    // Back-to-back reservations are merged so individual bookings can't be told apart.
    expect(res.body.busy).toEqual([{ start: `${day}T09:30`, end: `${day}T13:30` }])
    expect(JSON.stringify(res.body)).not.toMatch(/Sam|GJ-/)
    expect((await request(app).get(`/api/public/availability?from=${day}&to=${futureDate(100)}`)).status).toBe(400)

    const ops = (await request(app).get('/api/admin/operations').set(auth)).body
    await request(app)
      .put('/api/admin/operations')
      .set(auth)
      .send({ ...ops, availability: { ...ops.availability, showPublicAvailability: false } })
      .expect(200)
    const hidden = await request(app).get(`/api/public/availability?from=${day}&to=${day}`)
    expect(hidden.body).toMatchObject({ published: false, busy: [] })
    // Requests are still checked on the server.
    expect((await submit(localRide({ pickupTime: '10:00' }))).status).toBe(409)
  })

  it('shows requests, confirmed bookings and blocks on the admin calendar', async () => {
    const a = await create(localRide())
    await create(localRide({ pickupTime: '15:00' }))
    await setStatus(a, 'confirmed').expect(200)
    const day = futureDate(10)
    await request(app)
      .post('/api/admin/schedule/blocks')
      .set(auth)
      .send({ kind: 'personal', startsAt: `${day}T19:00`, endsAt: `${day}T22:00` })
      .expect(201)
    const res = await request(app).get(`/api/admin/schedule?from=${day}&to=${day}`).set(auth)
    expect(res.body.entries.map((e: { kind: string; active: boolean }) => [e.kind, e.active])).toEqual([
      ['booking', true],
      ['booking', false],
      ['personal', true],
    ])
    const check = await request(app).get(`/api/admin/schedule/check?startsAt=${day}T11:00&endsAt=${day}T12:00`).set(auth)
    expect(check.body.conflicts).toHaveLength(1)
  })

  it('filters the booking list by category and counts open requests', async () => {
    await create(localRide())
    await create({ ...localRide(), bookingType: 'three_day', dropoffAddress: null, pickupDate: futureDate(40) })
    const list = await request(app).get('/api/admin/bookings?category=multi_day').set(auth)
    expect(list.body.bookings.map((b: { bookingType: string }) => b.bookingType)).toEqual(['three_day'])
    const stats = await request(app).get('/api/admin/stats').set(auth)
    expect(stats.body.openByCategory).toMatchObject({ local_ride: 1, multi_day: 1, day_trip: 0 })
  })
})

describe('quotes', () => {
  it('drafts, sends and records a quote', async () => {
    const id = await create({ ...localRide({ email: 'sam@example.com' }), bookingType: 'day_trip', dropoffAddress: null })
    const draft = await request(app)
      .post(`/api/admin/bookings/${id}/quotes`)
      .set(auth)
      .send({ amountCents: 65000, depositCents: 10000, inclusions: 'Driver, fuel', exclusions: 'Tolls, parking, tickets', validUntil: futureDate(5) })
    expect(draft.status).toBe(201)
    expect(draft.body.quotes[0]).toMatchObject({ amountCents: 65000, status: 'draft' })
    sent.length = 0
    const sentQuote = await request(app).patch(`/api/admin/quotes/${draft.body.quotes[0].id}`).set(auth).send({ status: 'sent', sendEmail: true })
    expect(sentQuote.body.emailed).toBe(true)
    expect(sentQuote.body.quotes[0].sentAt).toBeTruthy()
    expect(sent[0]).toMatchObject({ to: 'sam@example.com' })
    expect(sent[0].text).toContain('$650')
    expect(sent[0].text).toContain('Tolls, parking, tickets')
    expect(sentQuote.body.history.filter((h: { eventType: string }) => h.eventType === 'quote')).toHaveLength(2)
    expect((await request(app).patch('/api/admin/quotes/999999').set(auth).send({ status: 'sent' })).status).toBe(404)
    expect((await request(app).post(`/api/admin/bookings/${id}/quotes`).set(auth).send({ amountCents: -5 })).status).toBe(400)
  })
})

describe('pricing and fare estimates', () => {
  it('shows no prices or estimates until the owner sets them', async () => {
    expect((await request(app).post('/api/public/fare-estimate').send({ distanceMiles: 5, durationMinutes: 15, stops: 0, pickupTime: '12:00' })).body).toEqual({
      available: false,
    })
    const settings = await request(app).get('/api/public/settings')
    expect(settings.body.pricing).toMatchObject({ localEstimates: false })
    expect(settings.body.pricing.tours).toBeNull()
    expect(settings.body.vehicle).toMatchObject({ name: 'Private SUV', seats: null })
  })

  it('estimates local fares from configured rates and stores the estimate on requests', async () => {
    const pricing = (await request(app).get('/api/admin/pricing').set(auth)).body
    await request(app)
      .put('/api/admin/pricing')
      .set(auth)
      .send({
        ...pricing,
        local: { ...pricing.local, showEstimate: true, baseFareCents: 1000, perMileCents: 300, extraStopCents: 500, minimumFareCents: 2000 },
        tours: { ...pricing.tours, showPrices: true, fullDayCents: 60000 },
      })
      .expect(200)
    const est = await request(app).post('/api/public/fare-estimate').send({ distanceMiles: 10, durationMinutes: 25, stops: 1, pickupTime: '12:00' })
    expect(est.body.available).toBe(true)
    expect(est.body.estimate.basisCents).toBe(1000 + 3000 + 500)
    expect(est.body.estimate.lowCents).toBeLessThan(est.body.estimate.highCents)
    const short = await request(app).post('/api/public/fare-estimate').send({ distanceMiles: 1, durationMinutes: 5, stops: 0, pickupTime: '12:00' })
    expect(short.body.estimate.basisCents).toBe(2000)
    expect((await request(app).get('/api/public/settings')).body.pricing.tours).toMatchObject({ fullDayCents: 60000 })

    const id = await create(localRide({ routeDistanceMiles: 10, routeDurationMinutes: 25 }))
    expect((await request(app).get(`/api/admin/bookings/${id}`).set(auth)).body.booking.fareEstimateCents).toBe(4000)
  })

  it('rejects invalid pricing and operations', async () => {
    const pricing = (await request(app).get('/api/admin/pricing').set(auth)).body
    expect(
      (
        await request(app)
          .put('/api/admin/pricing')
          .set(auth)
          .send({ ...pricing, local: { ...pricing.local, perMileCents: -1 } })
      ).status,
    ).toBe(400)
    const ops = (await request(app).get('/api/admin/operations').set(auth)).body
    expect(
      (
        await request(app)
          .put('/api/admin/operations')
          .set(auth)
          .send({ ...ops, vehicle: { ...ops.vehicle, photoUrl: 'javascript:x' } })
      ).status,
    ).toBe(400)
    expect((await request(app).put('/api/admin/pricing').send(pricing)).status).toBe(401)
  })
})

describe('destinations and experiences', () => {
  it('serves destinations under the old and new endpoints', async () => {
    const tours = await request(app).get('/api/public/tours')
    const destinations = await request(app).get('/api/public/destinations')
    expect(destinations.body.destinations).toEqual(tours.body.tours)
    const capeMay = destinations.body.destinations.find((d: { slug: string }) => d.slug === 'cape-may')
    expect(capeMay).toMatchObject({ region: 'new-jersey', startingPriceCents: null })
  })

  it('saves destination content, categories and location', async () => {
    const res = await request(app)
      .post('/api/admin/destinations')
      .set(auth)
      .send({
        slug: 'sandy-hook',
        name: 'Sandy Hook',
        region: 'new-jersey',
        summary: 'Beaches and a lighthouse on a barrier spit.',
        duration: 'Half day',
        startingPriceCents: null,
        priceNote: null,
        imageUrl: null,
        isActive: true,
        isFeatured: false,
        sortOrder: 300,
        categories: ['beach', 'nature'],
        location: 'Highlands, NJ',
        latitude: 40.4285,
        longitude: -74.0021,
        officialUrl: 'https://www.nps.gov/gate/planyourvisit/sandy-hook.htm',
        officialLabel: 'National Park Service',
        content: { whyVisit: 'Ocean beaches close to the city.', activities: ['Beach', 'Lighthouse'] },
      })
    expect(res.status).toBe(201)
    const pub = (await request(app).get('/api/public/destinations')).body.destinations.find((d: { slug: string }) => d.slug === 'sandy-hook')
    expect(pub).toMatchObject({ categories: ['beach', 'nature'], latitude: 40.4285, content: { whyVisit: 'Ocean beaches close to the city.' } })
    expect(
      (
        await request(app)
          .post('/api/admin/destinations')
          .set(auth)
          .send({ ...res.body.destination, officialUrl: 'ftp://x' })
      ).status,
    ).toBe(400)
    await request(app).delete(`/api/admin/destinations/${res.body.destination.id}`).set(auth).expect(200)
  })

  it('lists the nine seeded experiences and lets the owner edit or hide them', async () => {
    const pub = await request(app).get('/api/public/experiences')
    expect(pub.body.experiences).toHaveLength(9)
    expect(pub.body.experiences.every((e: { startingPriceCents: number | null }) => e.startingPriceCents === null)).toBe(true)
    const all = (await request(app).get('/api/admin/experiences').set(auth)).body.experiences
    const nyc = all.find((e: { slug: string }) => e.slug === 'new-york-city-classic')
    const upd = await request(app)
      .put(`/api/admin/experiences/${nyc.id}`)
      .set(auth)
      .send({
        ...nyc,
        isActive: false,
        data: { summary: 'Edited', days: [{ title: 'Manhattan', stops: [{ name: 'High Line', destinationSlug: 'high-line-hudson-yards' }] }] },
      })
    expect(upd.status).toBe(200)
    expect(upd.body.experience.data.summary).toBe('Edited')
    expect((await request(app).get('/api/public/experiences')).body.experiences).toHaveLength(8)
    expect(
      (
        await request(app)
          .post('/api/admin/experiences')
          .set(auth)
          .send({ ...nyc, id: undefined })
      ).status,
    ).toBe(409)
    expect(
      (
        await request(app)
          .post('/api/admin/experiences')
          .set(auth)
          .send({ ...nyc, slug: 'Bad Slug' })
      ).status,
    ).toBe(400)
  })
})

describe('photo uploads', () => {
  const png = Buffer.from(
    '89504e470d0a1a0a0000000d49484452000000010000000108060000001f15c4890000000d4944415478da63f8ffff3f0005fe02fea7d6a4b60000000049454e44ae426082',
    'hex',
  )
  it('stores real images and serves them', async () => {
    const res = await request(app).post('/api/admin/uploads').set(auth).set('Content-Type', 'image/png').send(png)
    expect(res.status).toBe(201)
    expect(res.body.url).toMatch(/\/api\/uploads\/[a-z0-9]+-[0-9a-f]{16}\.png$/)
    const path = new URL(res.body.url).pathname
    const file = await request(app).get(path)
    expect(file.status).toBe(200)
    expect(file.headers['content-type']).toBe('image/png')
    expect(file.headers['x-content-type-options']).toBe('nosniff')
  })
  it('rejects non-images, other types and anonymous uploads', async () => {
    expect((await request(app).post('/api/admin/uploads').set(auth).set('Content-Type', 'image/png').send(Buffer.from('<svg onload=alert(1)>'))).status).toBe(
      415,
    )
    expect((await request(app).post('/api/admin/uploads').set(auth).set('Content-Type', 'text/html').send('<b>hi</b>')).status).toBe(400)
    expect((await request(app).post('/api/admin/uploads').set('Content-Type', 'image/png').send(png)).status).toBe(401)
    expect((await request(app).get('/api/uploads/../package.json')).status).toBe(404)
  })
})
