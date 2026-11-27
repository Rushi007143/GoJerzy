import { describe, expect, it } from 'vitest'
import { emptyBooking, formatTime12, isValidPhone, nowInNewYork, toApiPayload, validateAll, validateStep, type BookingDraft } from './booking'

// 2026-11-27 15:00 UTC = 10:00 in New York (EST)
const NOW = new Date('2026-11-27T15:00:00Z')

const valid: BookingDraft = {
  ...emptyBooking,
  serviceType: 'airport',
  pickupAddress: '30 Hudson St, Jersey City, NJ',
  dropoffAddress: 'Newark Liberty International Airport (EWR)',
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

  it('requires addresses, date and time on step 1', () => {
    const e = validateStep(1, { ...emptyBooking }, NOW)
    expect(Object.keys(e).sort()).toEqual(['dropoffAddress', 'pickupAddress', 'pickupDate', 'pickupTime'])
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

  it('validates passenger counts', () => {
    expect(validateStep(2, { ...valid, adults: 0 }, NOW).adults).toBeDefined()
    expect(validateStep(2, { ...valid, luggage: -1 }, NOW).luggage).toBeDefined()
  })

  it('validates contact details', () => {
    const e = validateStep(3, { ...valid, fullName: 'A', email: 'not-an-email', phone: '12' }, NOW)
    expect(Object.keys(e).sort()).toEqual(['email', 'fullName', 'phone'])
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
  it('drops return fields for one-way trips', () => {
    const p = toApiPayload({ ...valid, returnDate: '2026-12-09', returnTime: '10:00' })
    expect(p.returnDate).toBeNull()
    expect(p.notes).toBeNull()
  })
})
