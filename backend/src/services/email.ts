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

const serviceNames: Record<string, string> = {
  airport: 'Airport transfer',
  local: 'Local ride',
  intercity: 'Intercity trip',
  family_group: 'Family or group ride',
  private_tour: 'Private tour',
  hourly: 'Hourly or full-day hire',
  corporate_event: 'Business or event ride',
}
const vehicleNames: Record<string, string> = { suv: 'SUV', family_van: 'Family van', no_preference: 'No preference' }

function bookingRows(b: Booking): [string, string][] {
  const rows: [string, string][] = [
    ['Reference', b.reference],
    ['Service', serviceNames[b.serviceType] ?? b.serviceType],
    ...(b.tourSlug ? [['Tour', b.tourSlug] as [string, string]] : []),
    ['Trip', b.tripType === 'round_trip' ? 'Round trip' : 'One way'],
    ['Pickup', b.pickupAddress],
    ['Destination', b.dropoffAddress],
    ['Pickup time', `${formatDateLong(b.pickupDate)}, ${formatTime12(b.pickupTime)} (ET)`],
  ]
  if (b.returnDate && b.returnTime) rows.push(['Return', `${formatDateLong(b.returnDate)}, ${formatTime12(b.returnTime)} (ET)`])
  if (b.flightNumber) rows.push(['Flight', b.flightNumber])
  rows.push(
    ['Passengers', `${b.adults} adult(s), ${b.children} child(ren)`],
    ['Luggage', `${b.luggage} bag(s)`],
    ['Vehicle preference', vehicleNames[b.vehiclePreference] ?? b.vehiclePreference],
    ['Name', b.customerName],
    ['Email', b.customerEmail],
    ['Phone', b.customerPhone],
  )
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

export function bookingNotificationEmail(b: Booking, siteUrl: string, to: string): MailMessage {
  const rows = bookingRows(b)
  const adminUrl = `${siteUrl}/admin/bookings/${b.id}`
  return {
    to,
    replyTo: b.customerEmail,
    subject: `New booking request ${b.reference} — ${formatDateLong(b.pickupDate)}, ${formatTime12(b.pickupTime)}`,
    text: `New booking request (not yet confirmed)\n\n${rows.map(([k, v]) => `${k}: ${v}`).join('\n')}\n\nManage it: ${adminUrl}\n`,
    html: `<p style="font-family:Arial,sans-serif">New booking request — <strong>not yet confirmed</strong>.</p>${table(rows)}<p style="font-family:Arial,sans-serif"><a href="${escapeHtml(adminUrl)}">Open in admin</a></p>`,
  }
}

export function customerAckEmail(b: Booking): MailMessage {
  const rows = bookingRows(b).filter(([k]) => !['Email'].includes(k))
  const first = b.customerName.split(' ')[0]
  const intro = `Hi ${first}, thanks for your request. We've received it and will contact you to confirm availability, the fare and pickup details. Your ride is not confirmed until we do.`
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
