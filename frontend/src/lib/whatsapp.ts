import {
  airportDirectionLabels,
  airportNames,
  bookingTypes,
  durationSummary,
  formatDateLong,
  formatTime12,
  isRideType,
  luggageSummary,
  paceLabels,
  passengerSummary,
  scheduleDay,
  tripTypeLabels,
  type BookingDraft,
} from './booking'

/** https://wa.me click-to-chat link. `number` must include the country code. */
export function whatsappLink(number: string, text?: string): string {
  const digits = number.replace(/\D/g, '')
  const base = `https://wa.me/${digits}`
  return text ? `${base}?text=${encodeURIComponent(text)}` : base
}

interface MessageOptions {
  reference?: string
  /** Display names for destination slugs. */
  destinationNames?: Record<string, string>
  experienceName?: string
}

/**
 * Structured, plain-text booking request for WhatsApp (*bold* is WhatsApp markup):
 * name, booking type, pickup, destinations, date and time, travelers,
 * requested duration and special instructions.
 */
export function buildWhatsAppBookingMessage(b: BookingDraft, opts: MessageOptions = {}): string {
  const ride = isRideType(b.bookingType)
  const type = bookingTypes[b.bookingType].label
  const lines: string[] = []
  lines.push(
    opts.reference
      ? `Hello gojerzy! I just sent request ${opts.reference}.`
      : ride
        ? `Hello gojerzy! I’d like to request a ride (${type.toLowerCase()}).`
        : `Hello gojerzy! I’d like to plan a trip (${type.toLowerCase()}).`,
  )
  lines.push('')
  const row = (label: string, value: string | undefined | null) => {
    if (value && value.trim()) lines.push(`*${label}:* ${value.trim()}`)
  }
  const name = (slug: string) => opts.destinationNames?.[slug] ?? slug
  row('Name', b.fullName)
  row('Booking type', type)
  if (opts.experienceName) row('Experience', opts.experienceName)
  if (b.bookingType === 'airport_transfer') {
    row('Airport', b.airportCode ? airportNames[b.airportCode] : '')
    row('Direction', b.airportDirection ? airportDirectionLabels[b.airportDirection] : '')
  }
  row(ride ? 'Pickup' : 'Starting from', b.pickupAddress)
  if (ride) row('Drop-off', b.dropoffAddress)
  if (b.additionalStops.filter(Boolean).length) row('Extra stops', b.additionalStops.filter(Boolean).join('; '))
  const dests = [...new Set([...(b.tourSlug ? [b.tourSlug] : []), ...b.destinations])].map(name)
  if (!ride && dests.length) row('Destinations', dests.join(', '))
  row('Date & time', b.pickupDate ? `${formatDateLong(b.pickupDate)} at ${formatTime12(b.pickupTime)}` : '')
  if (ride && b.bookingType !== 'airport_transfer' && b.tripType === 'round_trip') {
    row('Trip', tripTypeLabels.round_trip)
    row('Return', b.returnDate ? `${formatDateLong(b.returnDate)} at ${formatTime12(b.returnTime)}` : '')
  }
  row('Duration', durationSummary(b))
  row('Flight', b.flightNumber)
  if (b.sightseeingAfterPickup && b.bookingType === 'airport_transfer') row('Sightseeing', 'I’d like some sightseeing after pickup, if the schedule allows')
  row('Passengers', passengerSummary(b))
  row('Luggage', luggageSummary(b.luggage))
  if (!ride) {
    if (b.interests.length) row('Interests', b.interests.join(', '))
    if (b.travelPace) row('Pace', paceLabels[b.travelPace])
    row('Budget', b.budget)
    row('Accommodation', b.accommodation)
  }
  if (b.routeDistanceMiles !== null) {
    row('Route (Google Maps)', `${b.routeDistanceMiles} mi${b.routeDurationMinutes ? `, about ${Math.round(b.routeDurationMinutes)} min` : ''}`)
  }
  if (b.bookingType === 'custom_itinerary' && b.itinerary?.length) {
    lines.push('*Itinerary:*')
    b.itinerary.forEach((d, i) => {
      const times = scheduleDay(d)
      lines.push(`Day ${i + 1}${d.title ? ` — ${d.title}` : ''}`)
      d.stops.forEach((s, j) => lines.push(`  ${formatTime12(times[j])} ${s.name}`))
    })
  }
  row('Phone', b.phone)
  row('Email', b.email)
  row('Special instructions', b.notes)
  lines.push('')
  lines.push('Times are New York / New Jersey local time. I understand this is a request until you confirm it.')
  return lines.join('\n')
}

/** Short message for a general enquiry about a destination or experience. */
export function buildWhatsAppEnquiry(subject: string): string {
  return `Hello gojerzy! I’m interested in ${subject}. Could you help me plan it?`
}
