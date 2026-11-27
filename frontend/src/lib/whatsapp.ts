import { formatDateLong, formatTime12, luggageSummary, passengerSummary, serviceLabel, tripTypeLabels, vehicleLabels, type BookingDraft } from './booking'

/** https://wa.me click-to-chat link. `number` must include the country code. */
export function whatsappLink(number: string, text?: string): string {
  const digits = number.replace(/\D/g, '')
  const base = `https://wa.me/${digits}`
  return text ? `${base}?text=${encodeURIComponent(text)}` : base
}

/** Plain-text booking request, formatted for WhatsApp (*bold* is WhatsApp markup). */
export function buildWhatsAppBookingMessage(b: BookingDraft, opts: { reference?: string; tourName?: string } = {}): string {
  const lines: string[] = []
  lines.push(opts.reference ? `Hello gojerzy! I just sent booking request ${opts.reference}.` : 'Hello gojerzy! I’d like to request a ride.')
  lines.push('')
  const row = (label: string, value: string | undefined) => {
    if (value && value.trim()) lines.push(`*${label}:* ${value.trim()}`)
  }
  row('Name', b.fullName)
  row('Service', serviceLabel(b.serviceType) + (opts.tourName ? ` (${opts.tourName})` : ''))
  row('Trip', tripTypeLabels[b.tripType])
  row('Pickup', b.pickupAddress)
  row('Destination', b.dropoffAddress)
  row('Date & time', b.pickupDate ? `${formatDateLong(b.pickupDate)} at ${formatTime12(b.pickupTime)}` : '')
  if (b.tripType === 'round_trip') {
    row('Return', b.returnDate ? `${formatDateLong(b.returnDate)} at ${formatTime12(b.returnTime)}` : '')
  }
  row('Flight', b.flightNumber)
  row('Passengers', passengerSummary(b))
  row('Luggage', luggageSummary(b.luggage))
  row('Vehicle preference', vehicleLabels[b.vehiclePreference])
  row('Phone', b.phone)
  row('Email', b.email)
  row('Special instructions', b.notes)
  lines.push('')
  lines.push('Times are New York / New Jersey local time.')
  return lines.join('\n')
}
