import { z } from 'zod'
import { isRealDate, nowInNewYork } from './time.js'

export const SERVICE_TYPES = ['airport', 'local', 'intercity', 'family_group', 'private_tour', 'hourly', 'corporate_event'] as const
export const BOOKING_STATUSES = ['new', 'pending', 'confirmed', 'completed', 'cancelled'] as const
export const VEHICLES = ['suv', 'family_van', 'no_preference'] as const
export const REGIONS = ['new-york', 'new-jersey', 'long-distance'] as const

const SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/
const PHONE = /^[+\d\s().-]{7,25}$/

const text = (min: number, max: number, label: string) =>
  z
    .string({ error: `${label} is required.` })
    .trim()
    .min(min, min <= 1 ? `${label} is required.` : `${label} must be at least ${min} characters.`)
    .max(max, `${label} must be at most ${max} characters.`)

const optionalText = (max: number, label: string) =>
  z
    .string()
    .trim()
    .max(max, `${label} must be at most ${max} characters.`)
    .nullish()
    .transform((v) => (v ? v : null))

const date = (label: string) =>
  z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, `${label} must be a date (YYYY-MM-DD).`)
    .refine(isRealDate, `${label} is not a valid date.`)
const time = (label: string) => z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, `${label} must be a time (HH:MM).`)
const count = (min: number, max: number, label: string) =>
  z
    .number({ error: `${label} must be a number.` })
    .int(`${label} must be a whole number.`)
    .min(min, `${label} must be at least ${min}.`)
    .max(max, `${label} must be at most ${max}.`)

const phone = z
  .string({ error: 'Phone number is required.' })
  .trim()
  .regex(PHONE, 'Enter a valid phone number.')
  .refine((v) => {
    const n = v.replace(/\D/g, '').length
    return n >= 7 && n <= 15
  }, 'Enter a valid phone number.')

const email = z.string().trim().toLowerCase().pipe(z.email('Enter a valid email address.').max(254))

export const bookingSchema = z
  .object({
    serviceType: z.enum(SERVICE_TYPES, 'Choose a type of ride.'),
    tourSlug: z
      .string()
      .regex(SLUG, 'Invalid tour.')
      .max(80)
      .nullish()
      .transform((v) => v ?? null),
    tripType: z.enum(['one_way', 'round_trip'], 'Choose one way or round trip.'),
    pickupAddress: text(3, 300, 'Pickup address'),
    pickupPlaceId: optionalText(300, 'Pickup place'),
    dropoffAddress: text(3, 300, 'Destination address'),
    dropoffPlaceId: optionalText(300, 'Destination place'),
    pickupDate: date('Pickup date'),
    pickupTime: time('Pickup time'),
    returnDate: date('Return date')
      .nullish()
      .transform((v) => v ?? null),
    returnTime: time('Return time')
      .nullish()
      .transform((v) => v ?? null),
    flightNumber: z
      .string()
      .trim()
      .regex(/^[A-Za-z0-9 -]{2,10}$/, 'Flight number should look like UA 1234.')
      .nullish()
      .or(z.literal(''))
      .transform((v) => (v ? v.toUpperCase() : null)),
    adults: count(1, 50, 'Adults'),
    children: count(0, 30, 'Children'),
    luggage: count(0, 40, 'Luggage'),
    vehiclePreference: z.enum(VEHICLES, 'Choose a vehicle preference.'),
    fullName: text(2, 100, 'Full name'),
    email,
    phone,
    notes: optionalText(1000, 'Special instructions'),
  })
  .superRefine((b, ctx) => {
    const now = nowInNewYork()
    if (`${b.pickupDate}T${b.pickupTime}` <= `${now.date}T${now.time}`) {
      ctx.addIssue({ code: 'custom', path: ['pickupDate'], message: 'Pickup must be in the future (New York time).' })
    }
    if (b.tripType === 'round_trip') {
      if (!b.returnDate) ctx.addIssue({ code: 'custom', path: ['returnDate'], message: 'Return date is required for a round trip.' })
      if (!b.returnTime) ctx.addIssue({ code: 'custom', path: ['returnTime'], message: 'Return time is required for a round trip.' })
      if (b.returnDate && b.returnTime && `${b.returnDate}T${b.returnTime}` <= `${b.pickupDate}T${b.pickupTime}`) {
        ctx.addIssue({ code: 'custom', path: ['returnDate'], message: 'Return must be after the pickup.' })
      }
    }
    if (b.tourSlug && b.serviceType !== 'private_tour') {
      ctx.addIssue({ code: 'custom', path: ['tourSlug'], message: 'A tour can only be chosen for a private tour.' })
    }
  })
  .transform((b) => (b.tripType === 'one_way' ? { ...b, returnDate: null, returnTime: null } : b))

export type BookingInput = z.infer<typeof bookingSchema>

export const contactSchema = z.object({
  name: text(2, 100, 'Name'),
  email,
  phone: z
    .string()
    .trim()
    .max(25)
    .optional()
    .transform((v) => (v ? v : null))
    .refine((v) => v === null || (PHONE.test(v) && v.replace(/\D/g, '').length >= 7), 'Enter a valid phone number, or leave it blank.'),
  subject: text(1, 120, 'Subject'),
  message: text(10, 2000, 'Message'),
})

export const loginSchema = z.object({
  email: z.string().trim().toLowerCase().min(3).max(254),
  password: z.string().min(1).max(200),
})

export const passwordChangeSchema = z.object({
  currentPassword: z.string().min(1, 'Enter your current password.').max(200),
  newPassword: z.string().min(12, 'Use at least 12 characters.').max(200),
})

export const bookingListQuery = z.object({
  status: z.enum(BOOKING_STATUSES).optional(),
  search: z.string().trim().max(100).optional(),
  page: z.coerce.number().int().min(1).max(10_000).default(1),
})

export const bookingUpdateSchema = z
  .object({
    status: z.enum(BOOKING_STATUSES).optional(),
    adminNotes: z.string().trim().max(5000).nullish(),
    note: z.string().trim().max(500).optional(),
  })
  .refine((v) => v.status !== undefined || v.adminNotes !== undefined || (v.note && v.note.length > 0), 'Nothing to update.')

export const tourSchema = z.object({
  slug: z.string().trim().toLowerCase().regex(SLUG, 'Use lowercase words joined by hyphens.').max(80),
  name: text(2, 120, 'Name'),
  region: z.enum(REGIONS),
  summary: optionalText(500, 'Summary'),
  duration: optionalText(80, 'Duration'),
  startingPriceCents: z.number().int().min(0).max(100_000_00).nullable(),
  priceNote: optionalText(200, 'Price note'),
  imageUrl: z
    .string()
    .trim()
    .max(1000)
    .nullish()
    .transform((v) => (v ? v : null))
    .refine((v) => v === null || /^https:\/\//.test(v) || v.startsWith('/'), 'Image URL must start with https:// or /'),
  isActive: z.boolean(),
  isFeatured: z.boolean(),
  sortOrder: z.number().int().min(-10000).max(10000),
})

const settingText = (max: number) => z.string().trim().max(max).default('')

export const settingsSchema = z.object({
  contact: z.object({
    phone: settingText(25).refine((v) => v === '' || (PHONE.test(v) && v.replace(/\D/g, '').length >= 7), 'Enter a valid phone number.'),
    whatsapp: settingText(20)
      .transform((v) => v.replace(/\D/g, ''))
      .refine((v) => v === '' || (v.length >= 8 && v.length <= 15), 'WhatsApp number must include the country code.'),
    email: settingText(254).refine((v) => v === '' || z.email().safeParse(v).success, 'Enter a valid email address.'),
    hours: settingText(200),
  }),
  policies: z.object({
    cancellation: settingText(1000),
    changes: settingText(1000),
    flightDelays: settingText(1000),
    payment: settingText(1000),
    luggage: settingText(1000),
    childSeats: settingText(1000),
  }),
})

export type SiteSettings = z.infer<typeof settingsSchema>

/** First message per field, keyed by the top-level field name. */
export function fieldErrors(error: z.ZodError): Record<string, string> {
  const out: Record<string, string> = {}
  for (const issue of error.issues) {
    const key = issue.path.map(String).join('.') || '_'
    if (!out[key]) out[key] = issue.message
  }
  return out
}
