/**
 * One SUV, one schedule.
 *
 * Every booking has one or more driving windows (outbound, return, or a
 * multi-day block) stored in vehicle_schedule, padded by the configured
 * buffer and rest time. Windows hold the SUV only while the booking is
 * confirmed or completed; manual blocks (maintenance, personal time, rest)
 * always hold it.
 *
 * Overlaps are prevented twice:
 *  1. Confirmations and blocks take a transaction-scoped advisory lock and
 *     check for conflicts first, so the owner gets a clear message.
 *  2. A PostgreSQL exclusion constraint on active ranges rejects anything
 *     that slips past (e.g. two servers racing), so overlaps cannot be saved.
 */
import type pg from 'pg'
import { HttpError } from '../lib/errors.js'
import type { BookingCategory, BookingInput, Operations } from '../lib/schemas.js'
import { addDays, formatDateLong, formatTime12 } from '../lib/time.js'

export const TZ = 'America/New_York'
const LOCK_KEY = 7_342_001
const tsSql = (p: string) => `(${p}::timestamp AT TIME ZONE '${TZ}')`
const localSql = (col: string) => `to_char(${col} AT TIME ZONE '${TZ}', 'YYYY-MM-DD"T"HH24:MI')`

type Queryable = Pick<pg.PoolClient, 'query'>

/** A driving window in New York local time, "YYYY-MM-DDTHH:MM". */
export interface Window {
  label: string
  startsAt: string
  endsAt: string
}

export interface Conflict {
  id: number
  kind: string
  label: string | null
  reference: string | null
  status: string | null
  from: string
  until: string
  startsAt: string
  endsAt: string
}

/** Adds minutes to a local "YYYY-MM-DDTHH:MM" value (calendar arithmetic, no time-zone shift). */
export function addMinutesLocal(local: string, minutes: number): string {
  const d = new Date(`${local}:00Z`)
  d.setUTCMinutes(d.getUTCMinutes() + Math.round(minutes))
  return d.toISOString().slice(0, 16)
}

const clamp = (n: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, n))

/** Estimates how long the SUV is needed for a request. The owner can adjust windows before confirming. */
export function proposeWindows(b: BookingInput, ops: Operations): Window[] {
  const a = ops.availability
  const start = `${b.pickupDate}T${b.pickupTime}`
  if (b.category === 'local_ride' || b.category === 'airport_transfer') {
    const base = b.routeDurationMinutes
      ? clamp(Math.round(b.routeDurationMinutes), 15, 720)
      : b.category === 'airport_transfer'
        ? a.airportTransferMinutes
        : a.localRideMinutes
    const sightseeing = b.category === 'airport_transfer' && b.sightseeingAfterPickup ? a.halfDayHours * 60 : 0
    const minutes = base + b.additionalStops.length * a.extraStopMinutes + sightseeing
    const windows: Window[] = [{ label: 'Trip', startsAt: start, endsAt: addMinutesLocal(start, minutes) }]
    if (b.returnDate && b.returnTime) {
      const back = `${b.returnDate}T${b.returnTime}`
      windows.push({ label: 'Return', startsAt: back, endsAt: addMinutesLocal(back, base + b.additionalStops.length * a.extraStopMinutes) })
    }
    return windows
  }
  if (b.tripDays > 1) {
    let end = `${addDays(b.pickupDate, b.tripDays - 1)}T${a.multiDayEndTime}`
    if (end <= start) end = addMinutesLocal(start, a.fullDayHours * 60)
    return [{ label: `${b.tripDays}-day trip`, startsAt: start, endsAt: end }]
  }
  if (b.category === 'day_trip') {
    const hours = b.durationType === 'half_day' ? a.halfDayHours : a.fullDayHours
    return [{ label: b.durationType === 'half_day' ? 'Half day' : 'Full day', startsAt: start, endsAt: addMinutesLocal(start, hours * 60) }]
  }
  // Single-day custom itinerary: sum of planned stops and travel, within sensible bounds.
  const day = b.itinerary?.days[0]
  const planned = day ? day.stops.reduce((s, x) => s + (x.durationMinutes ?? 0) + (x.travelMinutesBefore ?? 0), 0) : 0
  const minutes = planned > 0 ? clamp(planned, 60, 16 * 60) : a.fullDayHours * 60
  return [{ label: 'Itinerary', startsAt: start, endsAt: addMinutesLocal(start, minutes) }]
}

/** Window plus buffer (and rest after multi-day trips) = time the SUV is unavailable to others. */
export function blockedRange(w: Pick<Window, 'startsAt' | 'endsAt'>, ops: Operations, multiDay: boolean) {
  const a = ops.availability
  const rest = multiDay ? a.restAfterMultiDayHours * 60 : 0
  return { from: addMinutesLocal(w.startsAt, -a.bufferMinutes), until: addMinutesLocal(w.endsAt, a.bufferMinutes + rest) }
}

const isMultiDay = (category: BookingCategory, tripDays: number) => (category === 'multi_day' || category === 'custom_trip') && tripDays > 1

const conflictSelect = `
  SELECT s.id, s.kind, s.label, b.reference, b.status,
         ${localSql('s.blocked_from')} AS "from", ${localSql('s.blocked_until')} AS "until",
         ${localSql('s.starts_at')} AS "startsAt", ${localSql('s.ends_at')} AS "endsAt"
  FROM vehicle_schedule s LEFT JOIN bookings b ON b.id = s.booking_id`

/** Active schedule entries that overlap any of the given ranges (local times). */
export async function findConflicts(q: Queryable, ranges: { from: string; until: string }[], excludeBookingId: number | null = null): Promise<Conflict[]> {
  if (ranges.length === 0) return []
  const { rows } = await q.query<Conflict>(
    `${conflictSelect}
     WHERE s.active
       AND ($3::bigint IS NULL OR s.booking_id IS DISTINCT FROM $3::bigint)
       AND EXISTS (
         SELECT 1 FROM unnest($1::text[], $2::text[]) AS r(f, u)
         WHERE tstzrange(s.blocked_from, s.blocked_until, '[)') && tstzrange(${tsSql('r.f')}, ${tsSql('r.u')}, '[)')
       )
     ORDER BY s.blocked_from`,
    [ranges.map((r) => r.from), ranges.map((r) => r.until), excludeBookingId],
  )
  return rows
}

const describe = (c: Conflict, withRef: boolean) => {
  const sameDay = c.startsAt.slice(0, 10) === c.endsAt.slice(0, 10)
  const when = `${formatDateLong(c.startsAt.slice(0, 10))}, ${formatTime12(c.startsAt.slice(11))} – ${sameDay ? '' : `${formatDateLong(c.endsAt.slice(0, 10))}, `}${formatTime12(c.endsAt.slice(11))}`
  if (!withRef) return when
  const what = c.kind === 'booking' ? `booking ${c.reference}` : `${c.kind} block`
  return `${what} (${when})`
}

export function conflictError(conflicts: Conflict[], audience: 'public' | 'admin'): HttpError {
  if (audience === 'public') {
    const busy = conflicts.map((c) => ({ start: c.from, end: c.until }))
    return new HttpError(
      409,
      `Our SUV is already reserved around that time (${describe(conflicts[0], false)}). Please choose another time, or contact us and we'll try to help.`,
      { pickupDate: 'The SUV is not available at this time.' },
      { busy },
    )
  }
  return new HttpError(
    409,
    `This overlaps ${conflicts.map((c) => describe(c, true)).join('; ')} (including buffers). Adjust the reservation times or resolve the other booking first.`,
    undefined,
    { conflicts },
  )
}

const lock = (q: Queryable) => q.query('SELECT pg_advisory_xact_lock($1)', [LOCK_KEY])

const isExclusionViolation = (err: unknown) => (err as { code?: string }).code === '23P01'

/** Inserts a booking's windows (inactive unless `active`). Call inside a transaction. */
export async function insertBookingWindows(
  q: Queryable,
  bookingId: number,
  windows: Window[],
  ops: Operations,
  category: BookingCategory,
  tripDays: number,
  active: boolean,
) {
  for (const w of windows) {
    const r = blockedRange(w, ops, isMultiDay(category, tripDays))
    await q.query(
      `INSERT INTO vehicle_schedule (kind, booking_id, label, starts_at, ends_at, blocked_from, blocked_until, active)
       VALUES ('booking', $1, $2, ${tsSql('$3')}, ${tsSql('$4')}, ${tsSql('$5')}, ${tsSql('$6')}, $7)`,
      [bookingId, w.label, w.startsAt, w.endsAt, r.from, r.until, active],
    )
  }
}

/** Reserves the SUV for a booking. Must run inside a transaction. Throws 409 on overlap. */
export async function activateBooking(q: Queryable, bookingId: number) {
  await lock(q)
  const { rows } = await q.query<{ from: string; until: string }>(
    `SELECT ${localSql('blocked_from')} AS "from", ${localSql('blocked_until')} AS "until" FROM vehicle_schedule WHERE booking_id = $1`,
    [bookingId],
  )
  if (rows.length === 0) throw new HttpError(409, 'This booking has no reservation times yet. Add them before confirming.')
  const conflicts = await findConflicts(q, rows, bookingId)
  if (conflicts.length) throw conflictError(conflicts, 'admin')
  try {
    await q.query('UPDATE vehicle_schedule SET active = true, updated_at = now() WHERE booking_id = $1', [bookingId])
  } catch (err) {
    if (isExclusionViolation(err)) throw new HttpError(409, 'Another reservation was confirmed for an overlapping time just now. Refresh and try again.')
    throw err
  }
}

export async function deactivateBooking(q: Queryable, bookingId: number) {
  await q.query('UPDATE vehicle_schedule SET active = false, updated_at = now() WHERE booking_id = $1', [bookingId])
}

/** Replaces a booking's windows. If the booking currently holds the SUV, the new times are checked first. */
export async function replaceBookingWindows(
  q: Queryable,
  bookingId: number,
  windows: Window[],
  ops: Operations,
  category: BookingCategory,
  tripDays: number,
  active: boolean,
) {
  if (active) {
    await lock(q)
    const ranges = windows.map((w) => blockedRange(w, ops, isMultiDay(category, tripDays)))
    const conflicts = await findConflicts(q, ranges, bookingId)
    if (conflicts.length) throw conflictError(conflicts, 'admin')
  }
  await q.query('DELETE FROM vehicle_schedule WHERE booking_id = $1', [bookingId])
  try {
    await insertBookingWindows(q, bookingId, windows, ops, category, tripDays, active)
  } catch (err) {
    if (isExclusionViolation(err)) throw new HttpError(409, 'These times overlap another reservation.')
    throw err
  }
}

/** Manual unavailability (maintenance, personal time, rest). Always active. */
export async function createBlock(q: Queryable, block: { kind: string; startsAt: string; endsAt: string; note: string | null }, adminId: number) {
  await lock(q)
  const conflicts = await findConflicts(q, [{ from: block.startsAt, until: block.endsAt }])
  if (conflicts.length) throw conflictError(conflicts, 'admin')
  try {
    const { rows } = await q.query<{ id: number }>(
      `INSERT INTO vehicle_schedule (kind, label, starts_at, ends_at, blocked_from, blocked_until, active, note, created_by)
       VALUES ($1, $1, ${tsSql('$2')}, ${tsSql('$3')}, ${tsSql('$2')}, ${tsSql('$3')}, true, $4, $5) RETURNING id`,
      [block.kind, block.startsAt, block.endsAt, block.note, adminId],
    )
    return rows[0].id
  } catch (err) {
    if (isExclusionViolation(err)) throw new HttpError(409, 'This block overlaps another reservation or block.')
    throw err
  }
}

/** Busy periods for the public calendar: times only, never who or why. */
export async function busyPeriods(q: Queryable, fromDate: string, toDate: string) {
  const { rows } = await q.query<{ start: string; end: string }>(
    `SELECT ${localSql('blocked_from')} AS "start", ${localSql('blocked_until')} AS "end"
     FROM vehicle_schedule
     WHERE active AND tstzrange(blocked_from, blocked_until, '[)') && tstzrange(${tsSql('$1')}, ${tsSql('$2')}, '[)')
     ORDER BY blocked_from`,
    [`${fromDate}T00:00`, `${addDays(toDate, 1)}T00:00`],
  )
  // Merge touching/overlapping periods so nothing about individual bookings leaks.
  const merged: { start: string; end: string }[] = []
  for (const r of rows) {
    const last = merged.at(-1)
    if (last && r.start <= last.end) last.end = r.end > last.end ? r.end : last.end
    else merged.push({ ...r })
  }
  return merged
}

/** Full schedule for the admin calendar, including pending requests (inactive). */
export async function scheduleBetween(q: Queryable, fromDate: string, toDate: string) {
  const { rows } = await q.query(
    `SELECT s.id, s.kind, s.label, s.active, s.note, s.booking_id AS "bookingId",
            b.reference, b.status, b.category, b.customer_name AS "customerName",
            ${localSql('s.starts_at')} AS "startsAt", ${localSql('s.ends_at')} AS "endsAt",
            ${localSql('s.blocked_from')} AS "blockedFrom", ${localSql('s.blocked_until')} AS "blockedUntil"
     FROM vehicle_schedule s LEFT JOIN bookings b ON b.id = s.booking_id
     WHERE tstzrange(s.blocked_from, s.blocked_until, '[)') && tstzrange(${tsSql('$1')}, ${tsSql('$2')}, '[)')
       AND (s.kind <> 'booking' OR b.status NOT IN ('cancelled', 'declined'))
     ORDER BY s.starts_at`,
    [`${fromDate}T00:00`, `${addDays(toDate, 1)}T00:00`],
  )
  return rows
}

export async function bookingWindows(q: Queryable, bookingId: number) {
  const { rows } = await q.query(
    `SELECT id, label, active, ${localSql('starts_at')} AS "startsAt", ${localSql('ends_at')} AS "endsAt",
            ${localSql('blocked_from')} AS "blockedFrom", ${localSql('blocked_until')} AS "blockedUntil"
     FROM vehicle_schedule WHERE booking_id = $1 ORDER BY starts_at`,
    [bookingId],
  )
  return rows
}
