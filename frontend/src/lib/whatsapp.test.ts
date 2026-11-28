import { describe, expect, it } from 'vitest'
import { emptyBooking, type BookingDraft } from './booking'
import { buildWhatsAppBookingMessage, whatsappLink } from './whatsapp'

const booking: BookingDraft = {
  ...emptyBooking,
  bookingType: 'point_to_point',
  tripType: 'round_trip',
  pickupAddress: '30 Hudson St, Jersey City, NJ',
  dropoffAddress: 'Princeton University, Princeton, NJ',
  pickupDate: '2026-12-05',
  pickupTime: '06:30',
  returnDate: '2026-12-12',
  returnTime: '19:15',
  adults: 2,
  children: 2,
  luggage: 4,
  fullName: 'Maria Lopez',
  email: 'maria@example.com',
  phone: '201-555-0142',
  notes: 'Two car seats please & thanks',
}

describe('buildWhatsAppBookingMessage', () => {
  const msg = buildWhatsAppBookingMessage(booking)
  it('includes every booking detail', () => {
    expect(msg).toContain('*Name:* Maria Lopez')
    expect(msg).toContain('*Booking type:* Point-to-point private ride')
    expect(msg).toContain('*Pickup:* 30 Hudson St, Jersey City, NJ')
    expect(msg).toContain('*Drop-off:* Princeton University, Princeton, NJ')
    expect(msg).toContain('*Date & time:* Sat, Dec 5, 2026 at 6:30 AM')
    expect(msg).toContain('*Return:* Sat, Dec 12, 2026 at 7:15 PM')
    expect(msg).toContain('*Passengers:* 2 adults, 2 children')
    expect(msg).toContain('*Luggage:* 4 bags')
    expect(msg).toContain('*Special instructions:* Two car seats please & thanks')
    expect(msg).toContain('request until you confirm')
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
  it('describes airport transfers', () => {
    const m = buildWhatsAppBookingMessage({
      ...booking,
      bookingType: 'airport_transfer',
      airportCode: 'JFK',
      airportDirection: 'pickup',
      flightNumber: 'DL 401',
    })
    expect(m).toContain('*Airport:* John F. Kennedy International Airport (JFK)')
    expect(m).toContain('*Direction:* Pick me up at the airport')
    expect(m).toContain('*Flight:* DL 401')
    expect(m).not.toContain('*Return:*')
  })
  it('lists destinations, duration and preferences for private trips', () => {
    const m = buildWhatsAppBookingMessage(
      { ...booking, bookingType: 'two_day', tourSlug: 'cape-may', destinations: ['asbury-park'], interests: ['beach'], travelPace: 'relaxed' },
      { destinationNames: { 'cape-may': 'Cape May', 'asbury-park': 'Asbury Park' } },
    )
    expect(m).toContain('*Starting from:* 30 Hudson St')
    expect(m).toContain('*Destinations:* Cape May, Asbury Park')
    expect(m).toContain('*Duration:* 2 days')
    expect(m).toContain('*Pace:* Relaxed')
    expect(m).not.toContain('*Drop-off:*')
  })
})

describe('whatsappLink', () => {
  it('builds a wa.me link with an encoded message', () => {
    const url = whatsappLink('+1 (201) 555-0100', 'Hi & hello\nthere')
    expect(url).toBe('https://wa.me/12015550100?text=Hi%20%26%20hello%0Athere')
    expect(decodeURIComponent(new URL(url).searchParams.get('text')!)).toBe('Hi & hello\nthere')
  })
})
