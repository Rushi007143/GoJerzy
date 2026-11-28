import type pg from 'pg'
import type { ItineraryInput } from '../lib/schemas.js'

type Queryable = Pick<pg.PoolClient, 'query'>

const hhmm = (t: string | null) => (t ? t.slice(0, 5) : null)

export async function saveItinerary(q: Queryable, bookingId: number, itinerary: ItineraryInput) {
  await q.query('DELETE FROM booking_itinerary_days WHERE booking_id = $1', [bookingId])
  for (const day of itinerary.days) {
    const { rows } = await q.query<{ id: number }>(
      `INSERT INTO booking_itinerary_days (booking_id, day_number, travel_date, title, start_time, notes)
       VALUES ($1, $2, $3, $4, $5, $6) RETURNING id`,
      [bookingId, day.dayNumber, day.date, day.title, day.startTime, day.notes],
    )
    let position = 0
    for (const stop of day.stops) {
      await q.query(
        `INSERT INTO booking_itinerary_stops (day_id, position, kind, name, destination_slug, duration_minutes, travel_minutes_before, planned_time, notes)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)`,
        [rows[0].id, position++, stop.kind, stop.name, stop.destinationSlug, stop.durationMinutes, stop.travelMinutesBefore, stop.plannedTime, stop.notes],
      )
    }
  }
}

export interface ItineraryOut {
  days: {
    dayNumber: number
    date: string | null
    title: string | null
    startTime: string | null
    notes: string | null
    stops: {
      kind: string
      name: string
      destinationSlug: string | null
      durationMinutes: number | null
      travelMinutesBefore: number | null
      plannedTime: string | null
      notes: string | null
    }[]
  }[]
}

export async function loadItinerary(q: Queryable, bookingId: number): Promise<ItineraryOut | null> {
  const days = await q.query<{
    id: number
    day_number: number
    travel_date: string | null
    title: string | null
    start_time: string | null
    notes: string | null
  }>('SELECT * FROM booking_itinerary_days WHERE booking_id = $1 ORDER BY day_number', [bookingId])
  if (days.rows.length === 0) return null
  const stops = await q.query(
    `SELECT s.* FROM booking_itinerary_stops s JOIN booking_itinerary_days d ON d.id = s.day_id
     WHERE d.booking_id = $1 ORDER BY d.day_number, s.position`,
    [bookingId],
  )
  return {
    days: days.rows.map((d) => ({
      dayNumber: d.day_number,
      date: d.travel_date,
      title: d.title,
      startTime: hhmm(d.start_time),
      notes: d.notes,
      stops: stops.rows
        .filter((s) => s.day_id === d.id)
        .map((s) => ({
          kind: s.kind,
          name: s.name,
          destinationSlug: s.destination_slug,
          durationMinutes: s.duration_minutes,
          travelMinutesBefore: s.travel_minutes_before,
          plannedTime: hhmm(s.planned_time),
          notes: s.notes,
        })),
    })),
  }
}
