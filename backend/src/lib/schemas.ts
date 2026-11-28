import { z } from 'zod'
import { isRealDate, nowInNewYork } from './time.js'

/** Legacy service types (v1 booking form). Still accepted and mapped to booking types. */
export const SERVICE_TYPES = ['airport', 'local', 'intercity', 'family_group', 'private_tour', 'hourly', 'corporate_event'] as const

/** What the customer asked for. Stored in bookings.service_type for new bookings. */
export const BOOKING_TYPES = ['local_ride', 'point_to_point', 'airport_transfer', 'day_trip', 'two_day', 'three_day', 'multi_day', 'custom_itinerary'] as const
export type BookingType = (typeof BOOKING_TYPES)[number]

/** Admin grouping of booking types. */
export const BOOKING_CATEGORIES = ['local_ride', 'day_trip', 'multi_day', 'custom_trip', 'airport_transfer'] as const
export type BookingCategory = (typeof BOOKING_CATEGORIES)[number]

export const BOOKING_STATUSES = ['new', 'pending', 'confirmed', 'completed', 'cancelled', 'declined'] as const
export type BookingStatus = (typeof BOOKING_STATUSES)[number]
/** Statuses that hold the SUV. */
export const RESERVING_STATUSES: readonly BookingStatus[] = ['confirmed', 'completed']

/** One SUV only. "family_van" is accepted from old clients and treated as "suv". */
export const VEHICLES = ['suv', 'no_preference'] as const
export const REGIONS = ['new-york', 'new-jersey', 'pennsylvania', 'long-distance'] as const
export const INTERESTS = ['city', 'nature', 'beach', 'history', 'shopping', 'food', 'family', 'photography', 'romantic', 'adventure'] as const
export const STOP_KINDS = ['pickup', 'destination', 'meal', 'rest', 'custom', 'dropoff'] as const
export const SCHEDULE_BLOCK_KINDS = ['maintenance', 'personal', 'rest', 'other'] as const
export const QUOTE_STATUSES = ['draft', 'sent', 'accepted', 'declined', 'withdrawn'] as const
export const AIRPORTS = ['EWR', 'JFK', 'LGA', 'PHL'] as const

export const categoryOf = (t: BookingType): BookingCategory =>
  t === 'local_ride' || t === 'point_to_point'
    ? 'local_ride'
    : t === 'airport_transfer'
      ? 'airport_transfer'
      : t === 'day_trip'
        ? 'day_trip'
        : t === 'custom_itinerary'
          ? 'custom_trip'
          : 'multi_day'

/** Maps v1 service types to v2 booking types. */
export const legacyTypeMap: Record<(typeof SERVICE_TYPES)[number], BookingType> = {
  airport: 'airport_transfer',
  local: 'point_to_point',
  intercity: 'point_to_point',
  family_group: 'point_to_point',
  corporate_event: 'point_to_point',
  private_tour: 'day_trip',
  hourly: 'day_trip',
}

const SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/
const PHONE = /^[+\d\s().-]{7,25}$/
const TIME = /^([01]\d|2[0-3]):[0-5]\d$/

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
const time = (label: string) => z.string().regex(TIME, `${label} must be a time (HH:MM).`)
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
const optionalEmail = z
  .union([email, z.literal('')])
  .nullish()
  .transform((v) => (v ? v : null))

const nullableCount = (min: number, max: number) =>
  z
    .number()
    .min(min)
    .max(max)
    .nullish()
    .transform((v) => v ?? null)

export const itineraryStopSchema = z.object({
  kind: z.enum(STOP_KINDS),
  name: text(1, 160, 'Stop name'),
  destinationSlug: z
    .string()
    .regex(SLUG)
    .max(80)
    .nullish()
    .transform((v) => v ?? null),
  durationMinutes: z
    .number()
    .int()
    .min(0)
    .max(1440)
    .nullish()
    .transform((v) => v ?? null),
  travelMinutesBefore: z
    .number()
    .int()
    .min(0)
    .max(1440)
    .nullish()
    .transform((v) => v ?? null),
  plannedTime: z
    .string()
    .regex(TIME)
    .nullish()
    .transform((v) => v ?? null),
  notes: optionalText(300, 'Stop notes'),
})

export const itineraryDaySchema = z.object({
  dayNumber: z.number().int().min(1).max(21),
  date: date('Day date')
    .nullish()
    .transform((v) => v ?? null),
  title: optionalText(120, 'Day title'),
  startTime: z
    .string()
    .regex(TIME)
    .nullish()
    .transform((v) => v ?? null),
  notes: optionalText(500, 'Day notes'),
  stops: z.array(itineraryStopSchema).max(20, 'Up to 20 stops per day.'),
})

export const itinerarySchema = z.object({ days: z.array(itineraryDaySchema).min(1).max(21) })
export type ItineraryInput = z.infer<typeof itinerarySchema>

const LOCAL_TYPES: BookingType[] = ['local_ride', 'point_to_point', 'airport_transfer']

export const bookingSchema = z
  .object({
    bookingType: z.enum(BOOKING_TYPES, 'Choose a type of trip.').optional(),
    serviceType: z.enum(SERVICE_TYPES, 'Choose a type of ride.').optional(),
    tourSlug: z
      .string()
      .regex(SLUG, 'Invalid tour.')
      .max(80)
      .nullish()
      .transform((v) => v ?? null),
    experienceSlug: z
      .string()
      .regex(SLUG, 'Invalid experience.')
      .max(80)
      .nullish()
      .transform((v) => v ?? null),
    tripType: z.enum(['one_way', 'round_trip'], 'Choose one way or round trip.').default('one_way'),
    durationType: z
      .enum(['half_day', 'full_day'])
      .nullish()
      .transform((v) => v ?? null),
    tripDays: z
      .number()
      .int()
      .min(1)
      .max(21)
      .nullish()
      .transform((v) => v ?? null),
    pickupAddress: text(3, 300, 'Pickup address'),
    pickupPlaceId: optionalText(300, 'Pickup place'),
    dropoffAddress: optionalText(300, 'Destination address'),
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
    airportCode: z
      .enum(AIRPORTS)
      .nullish()
      .transform((v) => v ?? null),
    airportDirection: z
      .enum(['pickup', 'dropoff'])
      .nullish()
      .transform((v) => v ?? null),
    sightseeingAfterPickup: z.boolean().default(false),
    adults: count(1, 50, 'Adults'),
    children: count(0, 30, 'Children'),
    luggage: count(0, 40, 'Luggage'),
    vehiclePreference: z
      .enum(['suv', 'family_van', 'no_preference'])
      .default('suv')
      .transform((v) => (v === 'family_van' ? 'suv' : v)),
    fullName: text(2, 100, 'Full name'),
    email: optionalEmail,
    phone,
    notes: optionalText(1000, 'Special instructions'),
    additionalStops: z
      .array(text(2, 200, 'Stop'))
      .max(10, 'Up to 10 extra stops.')
      .default([]),
    destinations: z
      .array(text(2, 120, 'Destination'))
      .max(30, 'Up to 30 destinations.')
      .default([]),
    interests: z.array(z.enum(INTERESTS)).max(INTERESTS.length).default([]),
    travelPace: z
      .enum(['relaxed', 'balanced', 'packed'])
      .nullish()
      .transform((v) => v ?? null),
    budget: optionalText(80, 'Budget'),
    accommodation: optionalText(300, 'Accommodation'),
    routeDistanceMiles: nullableCount(0, 3000),
    routeDurationMinutes: nullableCount(0, 3000),
    itinerary: itinerarySchema.nullish().transform((v) => v ?? null),
  })
  .superRefine((b, ctx) => {
    if (!b.bookingType && !b.serviceType) ctx.addIssue({ code: 'custom', path: ['bookingType'], message: 'Choose a type of trip.' })
    const type: BookingType = b.bookingType ?? legacyTypeMap[b.serviceType ?? 'local']
    const now = nowInNewYork()
    if (`${b.pickupDate}T${b.pickupTime}` <= `${now.date}T${now.time}`) {
      ctx.addIssue({ code: 'custom', path: ['pickupDate'], message: 'Pickup must be in the future (New York time).' })
    }
    if (LOCAL_TYPES.includes(type) && !b.dropoffAddress) {
      ctx.addIssue({ code: 'custom', path: ['dropoffAddress'], message: 'Destination address is required.' })
    }
    if (b.tripType === 'round_trip' && LOCAL_TYPES.includes(type)) {
      if (!b.returnDate) ctx.addIssue({ code: 'custom', path: ['returnDate'], message: 'Return date is required for a round trip.' })
      if (!b.returnTime) ctx.addIssue({ code: 'custom', path: ['returnTime'], message: 'Return time is required for a round trip.' })
      if (b.returnDate && b.returnTime && `${b.returnDate}T${b.returnTime}` <= `${b.pickupDate}T${b.pickupTime}`) {
        ctx.addIssue({ code: 'custom', path: ['returnDate'], message: 'Return must be after the pickup.' })
      }
    }
    if (type === 'multi_day' && (b.tripDays ?? 0) < 2) {
      ctx.addIssue({ code: 'custom', path: ['tripDays'], message: 'A multi-day journey needs at least 2 days.' })
    }
    if (type === 'custom_itinerary' && !b.itinerary) {
      ctx.addIssue({ code: 'custom', path: ['itinerary'], message: 'Add at least one day to your itinerary.' })
    }
    if (b.tourSlug && !['day_trip', 'two_day', 'three_day', 'multi_day', 'custom_itinerary'].includes(type)) {
      ctx.addIssue({ code: 'custom', path: ['tourSlug'], message: 'A tour can only be chosen for a private trip.' })
    }
    if (b.airportDirection && type !== 'airport_transfer') {
      ctx.addIssue({ code: 'custom', path: ['airportDirection'], message: 'Only for airport transfers.' })
    }
  })
  .transform((b) => {
    const bookingType: BookingType = b.bookingType ?? legacyTypeMap[b.serviceType ?? 'local']
    const isLocal = LOCAL_TYPES.includes(bookingType)
    const tripDays =
      bookingType === 'two_day'
        ? 2
        : bookingType === 'three_day'
          ? 3
          : bookingType === 'multi_day'
            ? (b.tripDays ?? 2)
            : bookingType === 'custom_itinerary'
              ? (b.itinerary?.days.length ?? b.tripDays ?? 1)
              : 1
    const destinations = [...new Set([...(b.tourSlug ? [b.tourSlug] : []), ...b.destinations])]
    return {
      ...b,
      bookingType,
      category: categoryOf(bookingType),
      tripDays,
      durationType: bookingType === 'day_trip' ? (b.durationType ?? 'full_day') : null,
      tripType: isLocal ? b.tripType : ('one_way' as const),
      returnDate: isLocal && b.tripType === 'round_trip' ? b.returnDate : null,
      returnTime: isLocal && b.tripType === 'round_trip' ? b.returnTime : null,
      dropoffAddress: b.dropoffAddress ?? (isLocal ? '' : 'Return to starting point'),
      destinations,
    }
  })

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
  category: z.enum(BOOKING_CATEGORIES).optional(),
  search: z.string().trim().max(100).optional(),
  page: z.coerce.number().int().min(1).max(10_000).default(1),
})

export const bookingUpdateSchema = z
  .object({
    status: z.enum(BOOKING_STATUSES).optional(),
    adminNotes: z.string().trim().max(5000).nullish(),
    note: z.string().trim().max(500).optional(),
    reason: z.string().trim().max(500).optional(),
    notifyCustomer: z.boolean().default(false),
  })
  .refine((v) => v.status !== undefined || v.adminNotes !== undefined || (v.note && v.note.length > 0), 'Nothing to update.')

/** A local date-time in New York, "YYYY-MM-DDTHH:MM". */
export const localDateTime = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}T([01]\d|2[0-3]):[0-5]\d$/, 'Use a date and time.')
  .refine((v) => isRealDate(v.slice(0, 10)), 'Not a valid date.')

export const reservationsSchema = z.object({
  windows: z
    .array(
      z
        .object({ label: optionalText(40, 'Label'), startsAt: localDateTime, endsAt: localDateTime })
        .refine((w) => w.endsAt > w.startsAt, { message: 'End must be after start.', path: ['endsAt'] }),
    )
    .min(1, 'Add at least one time window.')
    .max(10),
})

export const scheduleBlockSchema = z
  .object({
    kind: z.enum(SCHEDULE_BLOCK_KINDS),
    startsAt: localDateTime,
    endsAt: localDateTime,
    note: optionalText(300, 'Note'),
  })
  .refine((w) => w.endsAt > w.startsAt, { message: 'End must be after start.', path: ['endsAt'] })

export const scheduleQuery = z
  .object({ from: date('From'), to: date('To') })
  .refine((q) => q.to >= q.from, { message: '"to" must be on or after "from".', path: ['to'] })

export const quoteSchema = z.object({
  amountCents: z.number().int().min(0).max(10_000_000),
  depositCents: z
    .number()
    .int()
    .min(0)
    .max(10_000_000)
    .nullish()
    .transform((v) => v ?? null),
  inclusions: optionalText(2000, 'Inclusions'),
  exclusions: optionalText(2000, 'Exclusions'),
  notes: optionalText(2000, 'Notes'),
  validUntil: date('Valid until')
    .nullish()
    .transform((v) => v ?? null),
})

export const quoteUpdateSchema = z.object({
  status: z.enum(QUOTE_STATUSES),
  sendEmail: z.boolean().default(false),
})

const stringList = (max: number, itemMax = 200) => z.array(z.string().trim().min(1).max(itemMax)).max(max).default([])

export const destinationContentSchema = z
  .object({
    description: stringList(8, 1500),
    whyVisit: z.string().trim().max(600).default(''),
    highlights: stringList(15),
    activities: stringList(15),
    nearby: stringList(15),
    tips: stringList(10, 400),
    bestSeason: z.string().trim().max(200).default(''),
    recommendedDuration: z.string().trim().max(80).default(''),
    combos: stringList(10),
  })
  .partial()
  .default({})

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
  // Destination directory fields (optional for backward compatibility)
  categories: z.array(z.enum(INTERESTS)).max(INTERESTS.length).default([]),
  location: optionalText(160, 'Location'),
  latitude: z
    .number()
    .min(-90)
    .max(90)
    .nullish()
    .transform((v) => v ?? null),
  longitude: z
    .number()
    .min(-180)
    .max(180)
    .nullish()
    .transform((v) => v ?? null),
  officialUrl: z
    .string()
    .trim()
    .max(500)
    .nullish()
    .transform((v) => (v ? v : null))
    .refine((v) => v === null || /^https?:\/\//.test(v), 'Official website must start with http:// or https://'),
  officialLabel: optionalText(120, 'Official site name'),
  imageAlt: optionalText(200, 'Image description'),
  content: destinationContentSchema,
})

const experienceStopSchema = z.object({
  name: text(1, 160, 'Stop'),
  destinationSlug: z
    .string()
    .regex(SLUG)
    .max(80)
    .nullish()
    .transform((v) => v ?? null),
  durationMinutes: z
    .number()
    .int()
    .min(0)
    .max(1440)
    .nullish()
    .transform((v) => v ?? null),
  note: optionalText(300, 'Note'),
  optional: z.boolean().default(false),
  walking: z.boolean().default(false),
  ticketed: z.boolean().default(false),
  transit: z.boolean().default(false),
})

export const experienceDataSchema = z.object({
  summary: z
    .string()
    .trim()
    .max(400)
    .nullish()
    .transform((v) => v ?? ''),
  description: stringList(6, 1500),
  lengthLabel: z
    .string()
    .trim()
    .max(60)
    .nullish()
    .transform((v) => v ?? ''),
  minDays: z.number().int().min(0).max(21).default(1),
  maxDays: z.number().int().min(0).max(21).default(1),
  durationType: z
    .enum(['half_day', 'full_day', 'multi_day'])
    .nullish()
    .transform((v) => v ?? null),
  imageUrl: z
    .string()
    .trim()
    .max(1000)
    .nullish()
    .transform((v) => v ?? '')
    .refine((v) => v === '' || /^https:\/\//.test(v) || v.startsWith('/'), 'Image URL must start with https:// or /'),
  imageAlt: z
    .string()
    .trim()
    .max(200)
    .nullish()
    .transform((v) => v ?? ''),
  days: z
    .array(
      z.object({
        title: text(1, 120, 'Day title'),
        summary: z
          .string()
          .trim()
          .max(600)
          .nullish()
          .transform((v) => v ?? ''),
        stops: z.array(experienceStopSchema).max(20),
      }),
    )
    .min(1, 'Add at least one day.')
    .max(14),
  includes: stringList(12),
  excludes: stringList(12),
  goodToKnow: stringList(10, 400),
})

export const experienceSchema = z.object({
  slug: z.string().trim().toLowerCase().regex(SLUG, 'Use lowercase words joined by hyphens.').max(80),
  name: text(2, 120, 'Name'),
  isActive: z.boolean(),
  isFeatured: z.boolean(),
  sortOrder: z.number().int().min(-10000).max(10000),
  startingPriceCents: z.number().int().min(0).max(100_000_00).nullable(),
  /** Full definition; null = use the website's built-in definition for this slug. */
  data: experienceDataSchema.nullable(),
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

const cents = z.number().int().min(0).max(10_000_000).nullable().default(null)

/** Vehicle, schedule rules and service area. Durations are scheduling estimates, editable in the admin. */
export const operationsSchema = z.object({
  vehicle: z
    .object({
      name: z.string().trim().min(1).max(80).default('Private SUV'),
      description: settingText(600),
      seats: z.number().int().min(1).max(15).nullable().default(null),
      bags: z.number().int().min(0).max(20).nullable().default(null),
      amenities: stringList(12, 80),
      childSeats: settingText(300),
      photoUrl: settingText(1000).refine((v) => v === '' || /^https:\/\//.test(v) || v.startsWith('/'), 'Photo URL must start with https:// or /'),
      photoAlt: settingText(200),
    })
    .default({ name: 'Private SUV', description: '', seats: null, bags: null, amenities: [], childSeats: '', photoUrl: '', photoAlt: '' }),
  availability: z
    .object({
      bufferMinutes: z.number().int().min(0).max(240).default(30),
      localRideMinutes: z.number().int().min(15).max(600).default(60),
      airportTransferMinutes: z.number().int().min(15).max(600).default(120),
      extraStopMinutes: z.number().int().min(0).max(120).default(10),
      halfDayHours: z.number().min(1).max(12).default(5),
      fullDayHours: z.number().min(2).max(16).default(10),
      multiDayEndTime: z.string().regex(TIME).default('20:00'),
      restAfterMultiDayHours: z.number().min(0).max(48).default(10),
      maxHoursPerDay: z.number().min(4).max(16).default(10),
      showPublicAvailability: z.boolean().default(true),
    })
    .default({
      bufferMinutes: 30,
      localRideMinutes: 60,
      airportTransferMinutes: 120,
      extraStopMinutes: 10,
      halfDayHours: 5,
      fullDayHours: 10,
      multiDayEndTime: '20:00',
      restAfterMultiDayHours: 10,
      maxHoursPerDay: 10,
      showPublicAvailability: true,
    }),
  serviceArea: z
    .object({
      summary: settingText(600),
      towns: stringList(40, 80),
      startingPointName: z.string().trim().min(1).max(120).default('Jersey City, NJ'),
      startingPointLat: z.number().min(-90).max(90).default(40.7178),
      startingPointLng: z.number().min(-180).max(180).default(-74.0431),
    })
    .default({ summary: '', towns: [], startingPointName: 'Jersey City, NJ', startingPointLat: 40.7178, startingPointLng: -74.0431 }),
})
export type Operations = z.infer<typeof operationsSchema>

/** Prices are never invented: every amount starts empty (null) until the owner sets it. */
export const pricingSchema = z.object({
  local: z
    .object({
      showEstimate: z.boolean().default(false),
      baseFareCents: cents,
      minimumFareCents: cents,
      perMileCents: cents,
      perMinuteCents: cents,
      waitingPerMinuteCents: cents,
      extraStopCents: cents,
      nightSurchargePercent: z.number().min(0).max(200).nullable().default(null),
      nightStart: z.string().regex(TIME).default('22:00'),
      nightEnd: z.string().regex(TIME).default('06:00'),
      longDistanceMiles: z.number().min(1).max(1000).nullable().default(null),
      longDistancePerMileCents: cents,
      specialTripNote: settingText(400),
    })
    .default({
      showEstimate: false,
      baseFareCents: null,
      minimumFareCents: null,
      perMileCents: null,
      perMinuteCents: null,
      waitingPerMinuteCents: null,
      extraStopCents: null,
      nightSurchargePercent: null,
      nightStart: '22:00',
      nightEnd: '06:00',
      longDistanceMiles: null,
      longDistancePerMileCents: null,
      specialTripNote: '',
    }),
  tours: z
    .object({
      showPrices: z.boolean().default(false),
      halfDayCents: cents,
      fullDayCents: cents,
      twoDayCents: cents,
      threeDayCents: cents,
      airportTransferFromCents: cents,
      pointToPointFromCents: cents,
      additionalHourCents: cents,
      additionalMileCents: cents,
      additionalStopCents: cents,
      customNote: settingText(400),
      specialDestinationNote: settingText(400),
    })
    .default({
      showPrices: false,
      halfDayCents: null,
      fullDayCents: null,
      twoDayCents: null,
      threeDayCents: null,
      airportTransferFromCents: null,
      pointToPointFromCents: null,
      additionalHourCents: null,
      additionalMileCents: null,
      additionalStopCents: null,
      customNote: '',
      specialDestinationNote: '',
    }),
  inclusions: stringList(15),
  exclusions: stringList(15),
})
export type Pricing = z.infer<typeof pricingSchema>

export const fareEstimateSchema = z.object({
  distanceMiles: z.number().min(0).max(1000),
  durationMinutes: z.number().min(0).max(1500),
  stops: z.number().int().min(0).max(10).default(0),
  pickupTime: z
    .string()
    .regex(TIME)
    .nullish()
    .transform((v) => v ?? null),
})

export const availabilityQuery = z
  .object({ from: date('From'), to: date('To') })
  .refine((q) => q.to >= q.from, { message: '"to" must be on or after "from".', path: ['to'] })

/** First message per field, keyed by the top-level field name. */
export function fieldErrors(error: z.ZodError): Record<string, string> {
  const out: Record<string, string> = {}
  for (const issue of error.issues) {
    const key = issue.path.map(String).join('.') || '_'
    if (!out[key]) out[key] = issue.message
  }
  return out
}
