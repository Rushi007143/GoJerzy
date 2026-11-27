import { Router } from 'express'
import type { AppContext } from '../app.js'
import { HttpError } from '../lib/errors.js'
import { toBooking, toTour, type BookingRow, type TourRow } from '../lib/mappers.js'
import { generateReference } from '../lib/reference.js'
import { bookingSchema, contactSchema, type BookingInput } from '../lib/schemas.js'
import { bookingNotificationEmail, contactNotificationEmail, customerAckEmail } from '../services/email.js'
import { getSettings, publicSettings } from '../services/settings.js'

/** Rejects submissions where the hidden "company" spam-trap field was filled in. */
const rejectSpam = (body: unknown) => {
  const trap = (body as { company?: unknown } | undefined)?.company
  if (typeof trap === 'string' && trap.trim() !== '') throw new HttpError(400, 'Your request could not be processed.')
}

export function publicRoutes(ctx: AppContext) {
  const { db, mailer, config, limits, logger } = ctx
  const r = Router()

  r.get('/health', async (_req, res) => {
    try {
      await db.query('SELECT 1')
      res.json({ status: 'ok', database: 'up' })
    } catch {
      res.status(503).json({ status: 'degraded', database: 'down' })
    }
  })

  r.get('/public/settings', limits.publicRead, async (_req, res) => {
    res.set('Cache-Control', 'no-cache')
    res.json(publicSettings(await getSettings(db)))
  })

  r.get('/public/tours', limits.publicRead, async (_req, res) => {
    const { rows } = await db.query<TourRow>('SELECT * FROM tours WHERE is_active ORDER BY sort_order, name')
    res.set('Cache-Control', 'no-cache')
    res.json({ tours: rows.map(toTour) })
  })

  r.post('/bookings', limits.booking, async (req, res) => {
    rejectSpam(req.body)
    const b: BookingInput = bookingSchema.parse(req.body ?? {})

    let row: BookingRow | undefined
    for (let attempt = 0; attempt < 5 && !row; attempt++) {
      const client = await db.connect()
      try {
        await client.query('BEGIN')
        const inserted = await client.query<BookingRow>(
          `INSERT INTO bookings (reference, service_type, tour_slug, trip_type, pickup_address, pickup_place_id, dropoff_address, dropoff_place_id,
             pickup_date, pickup_time, return_date, return_time, flight_number, adults, children, luggage, vehicle_preference,
             customer_name, customer_email, customer_phone, notes)
           VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18,$19,$20,$21)
           RETURNING *`,
          [
            generateReference(),
            b.serviceType,
            b.tourSlug,
            b.tripType,
            b.pickupAddress,
            b.pickupPlaceId,
            b.dropoffAddress,
            b.dropoffPlaceId,
            b.pickupDate,
            b.pickupTime,
            b.returnDate,
            b.returnTime,
            b.flightNumber,
            b.adults,
            b.children,
            b.luggage,
            b.vehiclePreference,
            b.fullName,
            b.email,
            b.phone,
            b.notes,
          ],
        )
        await client.query(`INSERT INTO booking_status_history (booking_id, from_status, to_status, note) VALUES ($1, NULL, 'new', 'Received from website')`, [
          inserted.rows[0].id,
        ])
        await client.query('COMMIT')
        row = inserted.rows[0]
      } catch (err) {
        await client.query('ROLLBACK')
        // Retry only on the (very unlikely) duplicate reference.
        if ((err as { code?: string; constraint?: string }).code !== '23505') throw err
      } finally {
        client.release()
      }
    }
    if (!row) throw new HttpError(503, 'We couldn’t save your request. Please try again.')

    const booking = toBooking(row)
    res.status(201).json({ reference: booking.reference, status: booking.status, createdAt: booking.createdAt })

    // Notifications are best-effort and never block or fail the request.
    const jobs: Promise<void>[] = []
    if (config.notifyEmail) jobs.push(mailer.send(bookingNotificationEmail(booking, config.siteUrl, config.notifyEmail)))
    if (config.sendCustomerAck) jobs.push(mailer.send(customerAckEmail(booking)))
    void Promise.allSettled(jobs).then((results) =>
      results.forEach((r) => r.status === 'rejected' && logger.error(`Email for ${booking.reference} failed:`, r.reason)),
    )
  })

  r.post('/contact', limits.contact, async (req, res) => {
    rejectSpam(req.body)
    const m = contactSchema.parse(req.body ?? {})
    await db.query('INSERT INTO contact_messages (name, email, phone, subject, message) VALUES ($1,$2,$3,$4,$5)', [
      m.name,
      m.email,
      m.phone,
      m.subject,
      m.message,
    ])
    res.status(201).json({ ok: true })
    if (config.notifyEmail) {
      mailer.send(contactNotificationEmail(m, config.notifyEmail)).catch((err) => logger.error('Contact email failed:', err))
    }
  })

  return r
}
