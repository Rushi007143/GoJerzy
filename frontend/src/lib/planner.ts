/**
 * Suggested itineraries from curated destination data — no AI, no live
 * optimisation. Destinations are matched to the traveler's interests, kept
 * within a sensible radius for the trip length, ordered by a simple
 * nearest-next rule and split into days that respect the chosen pace.
 *
 * Travel times here are rough planning figures from straight-line distance
 * (shown as such in the interface); Google Maps replaces them when configured.
 */
import type { Destination } from '../content/destinations'
import { newId, type Interest, type ItineraryDay, type ItineraryStop, type TravelPace } from './booking'
import { haversineMiles, roughDriveMinutes, type LatLng } from './geo'

export type TripLength = 'half_day' | 'full_day' | '2' | '3' | 'custom'

export interface PlannerInput {
  startName: string
  start: LatLng
  selected: string[]
  length: TripLength
  customDays: number
  interests: Interest[]
  pace: TravelPace | ''
}

export interface PlannerResult {
  days: ItineraryDay[]
  /** Chosen destinations that did not fit the time available. */
  leftOver: Destination[]
  /** Destinations the planner added because none (or too few) were chosen. */
  suggested: Destination[]
}

export const dayCount = (length: TripLength, customDays: number) =>
  length === 'half_day' || length === 'full_day' ? 1 : length === 'custom' ? Math.min(21, Math.max(2, customDays)) : Number(length)

/** Sightseeing minutes per day for each pace (not counting driving). */
const PACE_MINUTES: Record<TravelPace, number> = { relaxed: 270, balanced: 360, packed: 450 }

/** How far from the start a trip of this length sensibly reaches (straight-line miles). */
export function radiusFor(days: number, length: TripLength) {
  if (length === 'half_day') return 30
  if (days === 1) return 75
  if (days === 2) return 160
  if (days === 3) return 260
  return 420
}

const stop = (kind: ItineraryStop['kind'], name: string, extra: Partial<ItineraryStop> = {}): ItineraryStop => ({
  id: newId(),
  kind,
  name,
  destinationSlug: null,
  durationMinutes: 0,
  travelMinutesBefore: null,
  fixedTime: '',
  notes: '',
  ...extra,
})

const point = (d: Destination): LatLng | null => (d.lat !== null && d.lng !== null ? { lat: d.lat, lng: d.lng } : null)

function score(d: Destination, interests: Interest[]) {
  const overlap = d.categories.filter((c) => interests.includes(c)).length
  return overlap * 10 + (d.featured ? 3 : 0)
}

/** Orders destinations by always driving to the nearest remaining one. */
export function nearestOrder(start: LatLng, list: Destination[]): Destination[] {
  const left = [...list]
  const out: Destination[] = []
  let here = start
  while (left.length) {
    let best = 0
    let bestDist = Infinity
    left.forEach((d, i) => {
      const p = point(d)
      const dist = p ? haversineMiles(here, p) : 9999
      if (dist < bestDist) {
        best = i
        bestDist = dist
      }
    })
    const [next] = left.splice(best, 1)
    out.push(next)
    here = point(next) ?? here
  }
  return out
}

export function planTrip(input: PlannerInput, all: Destination[]): PlannerResult {
  const days = dayCount(input.length, input.customDays)
  const pace: TravelPace = input.pace || 'balanced'
  const perDay = input.length === 'half_day' ? Math.round(PACE_MINUTES[pace] * 0.5) : PACE_MINUTES[pace]
  const radius = radiusFor(days, input.length)

  const chosen = input.selected.map((s) => all.find((d) => d.slug === s)).filter((d): d is Destination => Boolean(d))
  const suggested: Destination[] = []
  const target = Math.max(1, Math.round((perDay * days) / 120))
  if (chosen.length < Math.min(target, 2)) {
    const pool = all
      .filter((d) => !chosen.includes(d) && point(d))
      .filter((d) => haversineMiles(input.start, point(d)!) <= radius)
      .filter((d) => (days > 1 || !d.limitedAvailability) && !d.umbrella)
      .sort((a, b) => score(b, input.interests) - score(a, input.interests) || haversineMiles(input.start, point(a)!) - haversineMiles(input.start, point(b)!))
    // Suggest only what fits the time available (sightseeing time, leaving room for driving and meals).
    const budget = perDay * days * 0.8
    let planned = chosen.reduce((n, d) => n + d.visitMinutes, 0)
    for (const d of pool) {
      if (chosen.length + suggested.length >= target) break
      if (input.interests.length && score(d, input.interests) < 10 && suggested.length > 0) continue
      if (suggested.length > 0 && planned + d.visitMinutes > budget) continue
      suggested.push(d)
      planned += d.visitMinutes
    }
  }

  const ordered = nearestOrder(input.start, [...chosen, ...suggested])
  const result: ItineraryDay[] = []
  const leftOver: Destination[] = []
  let queue = [...ordered]
  let here: LatLng = input.start
  let hereName = input.startName || 'Your pickup'

  for (let day = 0; day < days; day++) {
    const isLast = day === days - 1
    const stops: ItineraryStop[] = [stop('pickup', day === 0 ? hereName : `Start near ${hereName}`)]
    let used = 0
    let lunch = input.length === 'half_day'
    const remainingDays = days - day
    const share = Math.ceil(queue.length / remainingDays)
    let taken = 0
    while (queue.length) {
      const next = queue[0]
      const p = point(next) ?? here
      const drive = roughDriveMinutes(here, p)
      const visit = next.visitMinutes
      // Always place at least one stop per day; otherwise respect the day's time budget and a fair share.
      if (taken > 0 && (used + visit > perDay || (!isLast && taken >= share))) break
      if (!lunch && used + visit > perDay / 2 && taken > 0) {
        stops.push(stop('meal', 'Lunch break', { durationMinutes: 60, travelMinutesBefore: 10 }))
        lunch = true
      }
      stops.push(stop('destination', next.name, { destinationSlug: next.slug, durationMinutes: visit, travelMinutesBefore: drive }))
      used += visit
      taken++
      here = p
      hereName = next.name
      queue = queue.slice(1)
    }
    if (!lunch && taken > 0)
      stops.splice(Math.min(stops.length, 2 + Math.floor(taken / 2)), 0, stop('meal', 'Lunch break', { durationMinutes: 60, travelMinutesBefore: 10 }))
    // Stay out overnight when far from the start, or when tomorrow's first stop is closer to here than to the start.
    const nextPoint = queue[0] ? point(queue[0]) : null
    const onTheWay = nextPoint ? haversineMiles(here, nextPoint) < haversineMiles(input.start, nextPoint) && haversineMiles(here, input.start) > 25 : false
    if (!isLast && (haversineMiles(here, input.start) > 60 || onTheWay)) {
      stops.push(stop('rest', `Overnight near ${hereName}`, { travelMinutesBefore: 15, notes: 'You choose the hotel; the driver-host rests overnight too.' }))
    } else {
      stops.push(
        stop('dropoff', isLast ? `Back to ${input.startName || 'your drop-off'}` : `Back to ${input.startName || 'your hotel'}`, {
          travelMinutesBefore: roughDriveMinutes(here, input.start),
        }),
      )
      here = input.start
      hereName = input.startName || hereName
    }
    result.push({ id: newId(), title: '', startTime: '09:00', stops })
  }
  leftOver.push(...queue)
  return { days: result, leftOver, suggested }
}
