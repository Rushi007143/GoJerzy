import nodemailer, { type Transporter } from 'nodemailer'
import type { Config } from '../config/env.js'
import type { Booking } from '../lib/mappers.js'
import { formatDateLong, formatTime12 } from '../lib/time.js'

export interface MailMessage {
  to: string
  subject: string
  text: string
  html: string
  replyTo?: string
}

export interface Mailer {
  enabled: boolean
  send(msg: MailMessage): Promise<void>
}

export const escapeHtml = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;')

/** SMTP mailer. Without SMTP settings it logs and does nothing — requests are still saved. */
export function createMailer(config: Config, logger: Pick<Console, 'warn' | 'error'> = console): Mailer {
  if (!config.smtp || !config.mailFrom) {
    return {
      enabled: false,
      async send(msg) {
        logger.warn(`[email disabled] Would send "${msg.subject}" to ${msg.to}. Set SMTP_HOST and MAIL_FROM to enable.`)
      },
    }
  }
  const transport: Transporter = nodemailer.createTransport({
    host: config.smtp.host,
    port: config.smtp.port,
    secure: config.smtp.secure,
    auth: config.smtp.user ? { user: config.smtp.user, pass: config.smtp.pass } : undefined,
  })
  return {
    enabled: true,
    async send(msg) {
      await transport.sendMail({ from: config.mailFrom, ...msg })
    },
  }
}

export const bookingTypeNames: Record<string, string> = {
  local_ride: 'Local ride',
  point_to_point: 'Point-to-point private ride',
  airport_transfer: 'Airport transfer',
  day_trip: 'Private day trip',
  two_day: 'Two-day private tour',
  three_day: 'Three-day road trip',
  multi_day: 'Custom multi-day journey',
  custom_itinerary: 'Custom itinerary',
}
const vehicleNames: Record<string, string> = { suv: 'SUV', family_van: 'SUV', no_preference: 'No preference' }
const paceNames: Record<string, string> = { relaxed: 'Relaxed', balanced: 'Balanced', packed: 'Explore as much as possible' }

export interface ItineraryForEmail {
  days: { dayNumber: number; title: string | null; startTime: string | null; stops: { name: string; plannedTime: string | null }[] }[]
}

function bookingRows(b: Booking, itinerary?: ItineraryForEmail | null): [string, string][] {
  const rows: [string, string][] = [
    ['Reference', b.reference],
    ['Booking type', bookingTypeNames[b.bookingType] ?? b.bookingType],
  ]
  if (b.durationType) rows.push(['Duration', b.durationType === 'half_day' ? 'Half day' : 'Full day'])
  if (b.tripDays > 1) rows.push(['Days', `${b.tripDays}${b.endDate ? ` (until ${formatDateLong(b.endDate)})` : ''}`])
  if (b.experienceSlug) rows.push(['Experience', b.experienceSlug])
  if (b.tripType === 'round_trip') rows.push(['Trip', 'Round trip'])
  rows.push(['Pickup', b.pickupAddress])
  if (b.dropoffAddress) rows.push(['Destination', b.dropoffAddress])
  if (b.additionalStops.length) rows.push(['Extra stops', b.additionalStops.join('\n')])
  if (b.destinations.length) rows.push(['Destinations', b.destinations.join(', ')])
  rows.push(['Pickup time', `${formatDateLong(b.pickupDate)}, ${formatTime12(b.pickupTime)} (ET)`])
  if (b.returnDate && b.returnTime) rows.push(['Return', `${formatDateLong(b.returnDate)}, ${formatTime12(b.returnTime)} (ET)`])
  if (b.airportCode)
    rows.push([
      'Airport',
      `${b.airportCode}${b.airportDirection ? ` (${b.airportDirection === 'pickup' ? 'pickup from airport' : 'drop-off at airport'})` : ''}`,
    ])
  if (b.flightNumber) rows.push(['Flight', b.flightNumber])
  if (b.sightseeingAfterPickup) rows.push(['Sightseeing after pickup', 'Requested'])
  if (b.routeDistanceMiles !== null)
    rows.push(['Route estimate', `${b.routeDistanceMiles} mi${b.routeDurationMinutes ? `, about ${b.routeDurationMinutes} min` : ''} (Google Maps)`])
  if (b.fareEstimateCents !== null) rows.push(['Fare estimate shown', `$${(b.fareEstimateCents / 100).toFixed(2)}`])
  rows.push(
    ['Passengers', `${b.adults} adult(s), ${b.children} child(ren)`],
    ['Luggage', `${b.luggage} bag(s)`],
    ['Vehicle', vehicleNames[b.vehiclePreference] ?? b.vehiclePreference],
  )
  if (b.interests.length) rows.push(['Interests', b.interests.join(', ')])
  if (b.travelPace) rows.push(['Pace', paceNames[b.travelPace] ?? b.travelPace])
  if (b.budget) rows.push(['Budget', b.budget])
  if (b.accommodation) rows.push(['Accommodation', b.accommodation])
  if (itinerary?.days.length) {
    rows.push([
      'Itinerary',
      itinerary.days
        .map(
          (d) =>
            `Day ${d.dayNumber}${d.title ? ` — ${d.title}` : ''}${d.startTime ? ` (from ${formatTime12(d.startTime)})` : ''}: ${d.stops.map((x) => (x.plannedTime ? `${formatTime12(x.plannedTime)} ${x.name}` : x.name)).join(' → ')}`,
        )
        .join('\n'),
    ])
  }
  rows.push(['Name', b.customerName])
  if (b.customerEmail) rows.push(['Email', b.customerEmail])
  rows.push(['Phone', b.customerPhone])
  if (b.notes) rows.push(['Special instructions', b.notes])
  return rows
}

const table = (rows: [string, string][]) =>
  `<table cellpadding="6" style="border-collapse:collapse;font-family:Arial,sans-serif;font-size:14px">${rows
    .map(
      ([k, v]) =>
        `<tr><td style="color:#4a5b74;vertical-align:top;white-space:nowrap">${escapeHtml(k)}</td><td style="color:#0e2240;font-weight:bold;white-space:pre-line">${escapeHtml(v)}</td></tr>`,
    )
    .join('')}</table>`

export function bookingNotificationEmail(b: Booking, siteUrl: string, to: string, itinerary?: ItineraryForEmail | null): MailMessage {
  const rows = bookingRows(b, itinerary)
  const adminUrl = `${siteUrl}/admin/bookings/${b.id}`
  return {
    to,
    replyTo: b.customerEmail ?? undefined,
    subject: `New ${(bookingTypeNames[b.bookingType] ?? 'booking').toLowerCase()} request ${b.reference} — ${formatDateLong(b.pickupDate)}, ${formatTime12(b.pickupTime)}`,
    text: `New booking request (not yet confirmed)\n\n${rows.map(([k, v]) => `${k}: ${v}`).join('\n')}\n\nManage it: ${adminUrl}\n`,
    html: `<p style="font-family:Arial,sans-serif">New booking request — <strong>not yet confirmed</strong>.</p>${table(rows)}<p style="font-family:Arial,sans-serif"><a href="${escapeHtml(adminUrl)}">Open in admin</a></p>`,
  }
}

export function customerAckEmail(b: Booking & { customerEmail: string }, itinerary?: ItineraryForEmail | null): MailMessage {
  const rows = bookingRows(b, itinerary).filter(([k]) => !['Email', 'Fare estimate shown'].includes(k))
  const first = b.customerName.split(' ')[0]
  const intro = `Hi ${first}, thanks for your request. We've received it and will contact you to confirm availability, the price and pickup details. Your booking is not confirmed until we do.`
  return {
    to: b.customerEmail,
    subject: `We received your gojerzy request ${b.reference}`,
    text: `${intro}\n\n${rows.map(([k, v]) => `${k}: ${v}`).join('\n')}\n\n— gojerzy\n`,
    html: `<p style="font-family:Arial,sans-serif">${escapeHtml(intro)}</p>${table(rows)}<p style="font-family:Arial,sans-serif">— gojerzy</p>`,
  }
}

export function contactNotificationEmail(m: { name: string; email: string; phone: string | null; subject: string; message: string }, to: string): MailMessage {
  const rows: [string, string][] = [
    ['Name', m.name],
    ['Email', m.email],
    ...(m.phone ? [['Phone', m.phone] as [string, string]] : []),
    ['Subject', m.subject],
    ['Message', m.message],
  ]
  return {
    to,
    replyTo: m.email,
    subject: `Website message: ${m.subject} — ${m.name}`,
    text: rows.map(([k, v]) => `${k}: ${v}`).join('\n'),
    html: table(rows),
  }
}

const money = (c: number) => `$${(c / 100).toLocaleString('en-US', { minimumFractionDigits: c % 100 ? 2 : 0, maximumFractionDigits: 2 })}`

export function quoteEmail(
  b: Booking & { customerEmail: string },
  q: {
    amountCents: number
    depositCents: number | null
    inclusions: string | null
    exclusions: string | null
    notes: string | null
    validUntil: string | null
  },
): MailMessage {
  const first = b.customerName.split(' ')[0]
  const rows: [string, string][] = [
    ['Reference', b.reference],
    ['Trip', bookingTypeNames[b.bookingType] ?? b.bookingType],
    ['Date', `${formatDateLong(b.pickupDate)}, ${formatTime12(b.pickupTime)} (ET)`],
    ['Quoted price', money(q.amountCents)],
  ]
  if (q.depositCents !== null) rows.push(['Deposit', money(q.depositCents)])
  if (q.inclusions) rows.push(['Included', q.inclusions])
  if (q.exclusions) rows.push(['Not included', q.exclusions])
  if (q.notes) rows.push(['Notes', q.notes])
  if (q.validUntil) rows.push(['Quote valid until', formatDateLong(q.validUntil)])
  const intro = `Hi ${first}, here is your quote from gojerzy. Reply to this email, call or message us on WhatsApp to accept it. Your booking is confirmed once we confirm it with you.`
  return {
    to: b.customerEmail,
    subject: `Your gojerzy quote for ${b.reference}`,
    text: `${intro}\n\n${rows.map(([k, v]) => `${k}: ${v}`).join('\n')}\n\n— gojerzy\n`,
    html: `<p style="font-family:Arial,sans-serif">${escapeHtml(intro)}</p>${table(rows)}<p style="font-family:Arial,sans-serif">— gojerzy</p>`,
  }
}

export function statusEmail(b: Booking & { customerEmail: string }, status: 'confirmed' | 'declined' | 'cancelled', reason: string | null): MailMessage {
  const first = b.customerName.split(' ')[0]
  const when = `${formatDateLong(b.pickupDate)}, ${formatTime12(b.pickupTime)} (ET)`
  const lines: Record<typeof status, string> = {
    confirmed: `Hi ${first}, good news — your booking ${b.reference} for ${when} is confirmed. We'll be in touch with pickup details before the day.`,
    declined: `Hi ${first}, we're sorry — we can't take booking request ${b.reference} for ${when}.`,
    cancelled: `Hi ${first}, booking ${b.reference} for ${when} has been cancelled.`,
  }
  const body = `${lines[status]}${reason ? `\n\n${reason}` : ''}\n\nQuestions? Reply to this email or contact us by phone or WhatsApp.\n\n— gojerzy`
  return {
    to: b.customerEmail,
    subject: status === 'confirmed' ? `Confirmed: your gojerzy booking ${b.reference}` : `Update on your gojerzy request ${b.reference}`,
    text: body,
    html: `<div style="font-family:Arial,sans-serif;white-space:pre-line">${escapeHtml(body)}</div>`,
  }
}
