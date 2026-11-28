import { Router } from 'express'
import type { AppContext } from '../app.js'
import { HttpError } from '../lib/errors.js'
import { toBooking, toExperience, toTour, type BookingRow, type TourRow } from '../lib/mappers.js'
import { generateReference } from '../lib/reference.js'
import { availabilityQuery, bookingSchema, contactSchema, fareEstimateSchema, type BookingInput } from '../lib/schemas.js'
import { addDays } from '../lib/time.js'
import { blockedRange, busyPeriods, conflictError, findConflicts, insertBookingWindows, proposeWindows } from '../services/availability.js'
import { bookingNotificationEmail, contactNotificationEmail, customerAckEmail } from '../services/email.js'
import { estimateLocalFare } from '../services/fare.js'
import { saveItinerary } from '../services/itinerary.js'
import { getOperations, getPricing, publicOperations } from '../services/operations.js'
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

  // Contact details and policies (v1 shape) plus vehicle, service area and published pricing.
  r.get('/public/settings', limits.publicRead, async (_req, res) => {
    const [site, ops, pricing] = await Promise.all([getSettings(db), getOperations(db), getPricing(db)])
    res.set('Cache-Control', 'no-cache')
    res.json({ ...publicSettings(site), ...publicOperations(ops, pricing) })
  })

  const listDestinations = async () => {
    const { rows } = await db.query<TourRow>('SELECT * FROM tours WHERE is_active ORDER BY sort_order, name')
    return rows.map(toTour)
  }
  r.get('/public/tours', limits.publicRead, async (_req, res) => {
    res.set('Cache-Control', 'no-cache')
    res.json({ tours: await listDestinations() })
  })
  r.get('/public/destinations', limits.publicRead, async (_req, res) => {
    res.set('Cache-Control', 'no-cache')
    res.json({ destinations: await listDestinations() })
  })

  r.get('/public/experiences', limits.publicRead, async (_req, res) => {
    const { rows } = await db.query('SELECT * FROM experiences WHERE is_active ORDER BY sort_order, name')
    res.set('Cache-Control', 'no-cache')
    res.json({ experiences: rows.map(toExperience) })
  })

  // When is the SUV already reserved? Times only — never who or why.
  r.get('/public/availability', limits.publicRead, async (req, res) => {
    const q = availabilityQuery.parse(req.query)
    if (addDays(q.from, 62) < q.to) throw new HttpError(400, 'Ask for at most 62 days at a time.')
    const ops = await getOperations(db)
    res.set('Cache-Control', 'no-cache')
    if (!ops.availability.showPublicAvailability) {
      res.json({ timezone: 'America/New_York', published: false, busy: [] })
      return
    }
    res.json({ timezone: 'America/New_York', published: true, busy: await busyPeriods(db, q.from, q.to) })
  })

  // Local-ride fare estimate, only when the owner has switched estimates on.
  r.post('/public/fare-estimate', limits.publicRead, async (req, res) => {
    const input = fareEstimateSchema.parse(req.body ?? {})
    const estimate = estimateLocalFare(await getPricing(db), input)
    res.json(estimate ? { available: true, estimate } : { available: false })
  })

  r.post('/bookings', limits.booking, async (req, res) => {
    rejectSpam(req.body)
    const b: BookingInput = bookingSchema.parse(req.body ?? {})
    const [ops, pricing] = await Promise.all([getOperations(db), getPricing(db)])
    const windows = proposeWindows(b, ops)
    const multi = (b.category === 'multi_day' || b.category === 'custom_trip') && b.tripDays > 1

    // Tell the customer straight away if the SUV is already reserved.
    const conflicts = await findConflicts(
      db,
      windows.map((w) => blockedRange(w, ops, multi)),
    )
    if (conflicts.length) throw conflictError(conflicts, 'public')

    const fare =
      b.category === 'local_ride' && b.routeDistanceMiles !== null
        ? estimateLocalFare(pricing, {
            distanceMiles: b.routeDistanceMiles,
            durationMinutes: b.routeDurationMinutes ?? 0,
            stops: b.additionalStops.length,
            pickupTime: b.pickupTime,
          })
        : null

    let row: BookingRow | undefined
    for (let attempt = 0; attempt < 5 && !row; attempt++) {
      const client = await db.connect()
      try {
        await client.query('BEGIN')
        const inserted = await client.query<BookingRow>(
          `INSERT INTO bookings (reference, service_type, category, tour_slug, trip_type, pickup_address, pickup_place_id, dropoff_address, dropoff_place_id,
             pickup_date, pickup_time, return_date, return_time, flight_number, adults, children, luggage, vehicle_preference,
             customer_name, customer_email, customer_phone, notes,
             duration_type, trip_days, end_date, destinations, interests, travel_pace, budget, accommodation, additional_stops,
             airport_code, airport_direction, sightseeing_after_pickup, experience_slug, route_distance_miles, route_duration_minutes, fare_estimate_cents)
           VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18,$19,$20,$21,$22,
                   $23,$24,$25,$26,$27,$28,$29,$30,$31,$32,$33,$34,$35,$36,$37,$38)
           RETURNING *`,
          [
            generateReference(),
            b.bookingType,
            b.category,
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
            b.durationType,
            b.tripDays,
            b.tripDays > 1 ? addDays(b.pickupDate, b.tripDays - 1) : null,
            b.destinations,
            b.interests,
            b.travelPace,
            b.budget,
            b.accommodation,
            JSON.stringify(b.additionalStops),
            b.airportCode,
            b.airportDirection,
            b.sightseeingAfterPickup,
            b.experienceSlug,
            b.routeDistanceMiles,
            b.routeDurationMinutes === null ? null : Math.round(b.routeDurationMinutes),
            fare?.basisCents ?? null,
          ],
        )
        const id = inserted.rows[0].id
        await client.query(`INSERT INTO booking_status_history (booking_id, from_status, to_status, note) VALUES ($1, NULL, 'new', 'Received from website')`, [
          id,
        ])
        await insertBookingWindows(client, id, windows, ops, b.category, b.tripDays, false)
        if (b.itinerary) await saveItinerary(client, id, b.itinerary)
        await client.query('COMMIT')
        row = inserted.rows[0]
      } catch (err) {
        await client.query('ROLLBACK')
        // Retry only on the (very unlikely) duplicate reference.
        if ((err as { code?: string; constraint?: string }).constraint !== 'bookings_reference_key') throw err
      } finally {
        client.release()
      }
    }
    if (!row) throw new HttpError(503, 'We couldn’t save your request. Please try again.')

    const booking = toBooking(row)
    res.status(201).json({ reference: booking.reference, status: booking.status, createdAt: booking.createdAt, category: booking.category })

    // Notifications are best-effort and never block or fail the request.
    const itin = b.itinerary
      ? {
          days: b.itinerary.days.map((d) => ({
            dayNumber: d.dayNumber,
            title: d.title,
            startTime: d.startTime,
            stops: d.stops.map((s) => ({ name: s.name, plannedTime: s.plannedTime })),
          })),
        }
      : null
    const jobs: Promise<void>[] = []
    if (config.notifyEmail) jobs.push(mailer.send(bookingNotificationEmail(booking, config.siteUrl, config.notifyEmail, itin)))
    if (config.sendCustomerAck && booking.customerEmail) jobs.push(mailer.send(customerAckEmail({ ...booking, customerEmail: booking.customerEmail }, itin)))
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
