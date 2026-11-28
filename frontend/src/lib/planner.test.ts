import { describe, expect, it } from 'vitest'
import { destinations } from '../content/destinations'
import { dayCount, nearestOrder, planTrip } from './planner'

const start = { lat: 40.7178, lng: -74.0431 }
const base = { startName: 'Jersey City', start, selected: [], length: 'full_day' as const, customDays: 4, interests: [], pace: 'balanced' as const }

describe('planTrip', () => {
  it('suggests nearby destinations matching interests when none are chosen', () => {
    const r = planTrip({ ...base, interests: ['history'] }, destinations)
    expect(r.days).toHaveLength(1)
    expect(r.suggested.length).toBeGreaterThan(0)
    expect(r.suggested.every((d) => !d.limitedAvailability)).toBe(true)
    expect(r.suggested[0].categories).toContain('history')
    const kinds = r.days[0].stops.map((s) => s.kind)
    expect(kinds[0]).toBe('pickup')
    expect(kinds.at(-1)).toBe('dropoff')
    expect(kinds).toContain('meal')
  })

  it('keeps chosen destinations, in geographic order, and reports what does not fit', () => {
    const r = planTrip(
      { ...base, length: 'half_day', selected: ['central-park', 'liberty-state-park', 'times-square', 'brooklyn-bridge', 'manhattan'] },
      destinations,
    )
    const names = r.days[0].stops.filter((s) => s.kind === 'destination').map((s) => s.destinationSlug)
    expect(names[0]).toBe('liberty-state-park')
    expect(r.leftOver.length).toBeGreaterThan(0)
    expect(r.suggested).toHaveLength(0)
  })

  it('spreads a multi-day trip over the days with an overnight when far from the start', () => {
    const r = planTrip({ ...base, length: '2', selected: ['asbury-park', 'point-pleasant-beach', 'atlantic-city', 'cape-may'] }, destinations)
    expect(r.days).toHaveLength(2)
    expect(r.days[0].stops.at(-1)?.kind).toBe('rest')
    expect(r.days[1].stops.at(-1)?.kind).toBe('dropoff')
    const placed = r.days.flatMap((d) => d.stops).filter((s) => s.kind === 'destination')
    expect(placed.length + r.leftOver.length).toBe(4)
    expect(placed.length).toBeGreaterThanOrEqual(3)
  })

  it('counts days and orders by distance', () => {
    expect(dayCount('custom', 1)).toBe(2)
    expect(dayCount('3', 0)).toBe(3)
    const order = nearestOrder(
      start,
      destinations.filter((d) => ['princeton', 'hoboken', 'liberty-state-park'].includes(d.slug)),
    )
    expect(order.map((d) => d.slug)).toEqual(['liberty-state-park', 'hoboken', 'princeton'])
  })
})
