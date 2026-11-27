import { describe, expect, it } from 'vitest'
import { emptyBooking } from './booking'
import { buildWhatsAppBookingMessage, whatsappLink } from './whatsapp'

const booking = {
  ...emptyBooking,
  serviceType: 'airport' as const,
  tripType: 'round_trip' as const,
  pickupAddress: '30 Hudson St, Jersey City, NJ',
  dropoffAddress: 'JFK Terminal 4',
  pickupDate: '2026-12-05',
  pickupTime: '06:30',
  returnDate: '2026-12-12',
  returnTime: '19:15',
  flightNumber: 'DL 401',
  adults: 2,
  children: 2,
  luggage: 4,
  vehiclePreference: 'family_van' as const,
  fullName: 'Maria Lopez',
  email: 'maria@example.com',
  phone: '201-555-0142',
  notes: 'Two car seats please & thanks',
}

describe('buildWhatsAppBookingMessage', () => {
  const msg = buildWhatsAppBookingMessage(booking)
  it('includes every booking detail', () => {
    expect(msg).toContain('*Name:* Maria Lopez')
    expect(msg).toContain('*Pickup:* 30 Hudson St, Jersey City, NJ')
    expect(msg).toContain('*Destination:* JFK Terminal 4')
    expect(msg).toContain('*Date & time:* Sat, Dec 5, 2026 at 6:30 AM')
    expect(msg).toContain('*Return:* Sat, Dec 12, 2026 at 7:15 PM')
    expect(msg).toContain('*Passengers:* 2 adults, 2 children')
    expect(msg).toContain('*Luggage:* 4 bags')
    expect(msg).toContain('*Vehicle preference:* Family van')
    expect(msg).toContain('*Flight:* DL 401')
    expect(msg).toContain('*Special instructions:* Two car seats please & thanks')
  })
  it('mentions the reference when there is one', () => {
    expect(buildWhatsAppBookingMessage(booking, { reference: 'GJZ-AB12CD' })).toContain('GJZ-AB12CD')
  })
  it('omits empty optional rows', () => {
    const m = buildWhatsAppBookingMessage({ ...booking, flightNumber: '', notes: '', tripType: 'one_way' })
    expect(m).not.toContain('*Flight:*')
    expect(m).not.toContain('*Return:*')
    expect(m).not.toContain('*Special instructions:*')
  })
})

describe('whatsappLink', () => {
  it('builds a wa.me link with an encoded message', () => {
    const url = whatsappLink('+1 (201) 555-0100', 'Hi & hello\nthere')
    expect(url).toBe('https://wa.me/12015550100?text=Hi%20%26%20hello%0Athere')
    expect(decodeURIComponent(new URL(url).searchParams.get('text')!)).toBe('Hi & hello\nthere')
  })
})
