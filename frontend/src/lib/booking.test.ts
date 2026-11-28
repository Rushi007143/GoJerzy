import { describe, expect, it } from 'vitest'
import {
  emptyBooking,
  formatTime12,
  isValidPhone,
  nowInNewYork,
  scheduleDay,
  toApiPayload,
  tripDaysFor,
  validateAll,
  validateStep,
  type BookingDraft,
  type ItineraryDay,
} from './booking'

// 2026-11-27 15:00 UTC = 10:00 in New York (EST)
const NOW = new Date('2026-11-27T15:00:00Z')

const valid: BookingDraft = {
  ...emptyBooking,
  bookingType: 'point_to_point',
  pickupAddress: '30 Hudson St, Jersey City, NJ',
  dropoffAddress: 'Newark Penn Station, Newark, NJ',
  pickupDate: '2026-12-05',
  pickupTime: '06:30',
  adults: 2,
  children: 1,
  luggage: 3,
  fullName: 'Maria Lopez',
  email: 'maria@example.com',
  phone: '(201) 555-0142',
}

describe('nowInNewYork', () => {
  it('converts to New York local date and time', () => {
    expect(nowInNewYork(NOW)).toEqual({ date: '2026-11-27', time: '10:00' })
  })
})

describe('validateStep', () => {
  it('accepts a complete booking', () => {
    expect(validateAll(valid, NOW)).toEqual({})
  })

  it('requires addresses, date and time on step 1 for rides', () => {
    const e = validateStep(1, { ...emptyBooking, bookingType: 'local_ride' }, NOW)
    expect(Object.keys(e).sort()).toEqual(['dropoffAddress', 'pickupAddress', 'pickupDate', 'pickupTime'])
  })

  it('does not need a drop-off for private trips', () => {
    const e = validateStep(1, { ...emptyBooking, bookingType: 'day_trip' }, NOW)
    expect(Object.keys(e).sort()).toEqual(['pickupAddress', 'pickupDate', 'pickupTime'])
  })

  it('rejects a pickup in the past (New York time)', () => {
    const e = validateStep(1, { ...valid, pickupDate: '2026-11-27', pickupTime: '09:59' }, NOW)
    expect(e.pickupDate).toMatch(/future/)
    expect(validateStep(1, { ...valid, pickupDate: '2026-11-27', pickupTime: '10:30' }, NOW)).toEqual({})
  })

  it('needs a return after the pickup for round trips', () => {
    expect(validateStep(1, { ...valid, tripType: 'round_trip' }, NOW).returnDate).toBeDefined()
    const before = validateStep(1, { ...valid, tripType: 'round_trip', returnDate: '2026-12-05', returnTime: '06:00' }, NOW)
    expect(before.returnDate).toMatch(/after/)
    expect(validateStep(1, { ...valid, tripType: 'round_trip', returnDate: '2026-12-09', returnTime: '18:00' }, NOW)).toEqual({})
  })

  it('needs an airport and direction for airport transfers', () => {
    const e = validateStep(1, { ...valid, bookingType: 'airport_transfer' }, NOW)
    expect(Object.keys(e).sort()).toEqual(['airportCode', 'airportDirection'])
    expect(validateStep(1, { ...valid, bookingType: 'airport_transfer', airportCode: 'EWR', airportDirection: 'dropoff' }, NOW)).toEqual({})
  })

  it('checks multi-day length and itineraries', () => {
    expect(validateStep(1, { ...valid, bookingType: 'multi_day', tripDays: 1 }, NOW).tripDays).toBeDefined()
    expect(validateStep(1, { ...valid, bookingType: 'custom_itinerary' }, NOW).itinerary).toBeDefined()
  })

  it('validates passenger counts', () => {
    expect(validateStep(2, { ...valid, adults: 0 }, NOW).adults).toBeDefined()
    expect(validateStep(2, { ...valid, luggage: -1 }, NOW).luggage).toBeDefined()
  })

  it('validates contact details; email is optional', () => {
    const e = validateStep(3, { ...valid, fullName: 'A', email: 'not-an-email', phone: '12' }, NOW)
    expect(Object.keys(e).sort()).toEqual(['email', 'fullName', 'phone'])
    expect(validateStep(3, { ...valid, email: '' }, NOW)).toEqual({})
  })
})

describe('itineraries', () => {
  const day: ItineraryDay = {
    id: 'd1',
    title: 'New Jersey discovery',
    startTime: '09:00',
    stops: [
      { id: 'a', kind: 'pickup', name: 'Hotel', destinationSlug: null, durationMinutes: 0, travelMinutesBefore: null, fixedTime: '', notes: '' },
      {
        id: 'b',
        kind: 'destination',
        name: 'Liberty State Park',
        destinationSlug: 'liberty-state-park',
        durationMinutes: 90,
        travelMinutesBefore: 20,
        fixedTime: '',
        notes: '',
      },
      { id: 'c', kind: 'meal', name: 'Lunch', destinationSlug: null, durationMinutes: 60, travelMinutesBefore: 15, fixedTime: '13:00', notes: '' },
    ],
  }
  it('schedules stops from travel and visit times, honouring fixed times', () => {
    expect(scheduleDay(day)).toEqual(['09:00', '09:20', '13:00'])
  })
  it('counts trip days per booking type', () => {
    expect(tripDaysFor({ bookingType: 'three_day', tripDays: 9, itinerary: null })).toBe(3)
    expect(tripDaysFor({ bookingType: 'multi_day', tripDays: 5, itinerary: null })).toBe(5)
    expect(tripDaysFor({ bookingType: 'custom_itinerary', tripDays: 1, itinerary: [day, day] })).toBe(2)
  })
  it('sends planned times and dates with the itinerary', () => {
    const p = toApiPayload({ ...valid, bookingType: 'custom_itinerary', dropoffAddress: '', itinerary: [day, { ...day, id: 'd2', title: '' }] })
    expect(p.itinerary?.days.map((d) => d.date)).toEqual(['2026-12-05', '2026-12-06'])
    expect(p.itinerary?.days[0].stops[2]).toMatchObject({ name: 'Lunch', plannedTime: '13:00', kind: 'meal' })
    expect(p.itinerary?.days[1].title).toBeNull()
    expect(p.dropoffAddress).toBeNull()
  })
})

describe('helpers', () => {
  it('recognises phone numbers', () => {
    expect(isValidPhone('+1 201-555-0142')).toBe(true)
    expect(isValidPhone('call me')).toBe(false)
  })
  it('formats 12-hour time', () => {
    expect(formatTime12('00:05')).toBe('12:05 AM')
    expect(formatTime12('13:30')).toBe('1:30 PM')
  })
  it('drops return fields for one-way trips and ride-only fields for trips', () => {
    const p = toApiPayload({ ...valid, returnDate: '2026-12-09', returnTime: '10:00' })
    expect(p.returnDate).toBeNull()
    expect(p.notes).toBeNull()
    expect(p.vehiclePreference).toBe('suv')
    const trip = toApiPayload({ ...valid, bookingType: 'day_trip', airportCode: 'EWR', interests: ['food'], email: '' })
    expect(trip).toMatchObject({ airportCode: null, interests: ['food'], durationType: 'full_day', email: null })
  })
})
