/**
 * Booking requests (v2). One SUV serves both local rides and private trips,
 * so every request carries a booking type that tells the owner — and the
 * shared availability calendar — how long the SUV is needed.
 *
 * A request is never a confirmed reservation: the owner confirms each one.
 */

export type BookingType = 'local_ride' | 'point_to_point' | 'airport_transfer' | 'day_trip' | 'two_day' | 'three_day' | 'multi_day' | 'custom_itinerary'
export type TripType = 'one_way' | 'round_trip'
export type DurationType = 'half_day' | 'full_day'
export type AirportCode = 'EWR' | 'JFK' | 'LGA' | 'PHL'
export type AirportDirection = 'pickup' | 'dropoff'
export type TravelPace = 'relaxed' | 'balanced' | 'packed'
export type Interest = 'city' | 'nature' | 'beach' | 'history' | 'shopping' | 'food' | 'family' | 'photography' | 'romantic' | 'adventure'
export type StopKind = 'pickup' | 'destination' | 'meal' | 'rest' | 'custom' | 'dropoff'

export interface ItineraryStop {
  id: string
  kind: StopKind
  name: string
  destinationSlug: string | null
  /** Time spent at the stop. */
  durationMinutes: number
  /** Driving time from the previous stop, when known (Google Maps or the customer's own estimate). */
  travelMinutesBefore: number | null
  /** Optional fixed time chosen by the customer ("HH:MM"). */
  fixedTime: string
  notes: string
}

export interface ItineraryDay {
  id: string
  title: string
  startTime: string
  stops: ItineraryStop[]
}

export interface BookingDraft {
  bookingType: BookingType
  tourSlug: string
  experienceSlug: string
  tripType: TripType
  durationType: DurationType
  tripDays: number
  pickupAddress: string
  pickupPlaceId: string
  dropoffAddress: string
  dropoffPlaceId: string
  additionalStops: string[]
  pickupDate: string // YYYY-MM-DD, New York local date
  pickupTime: string // HH:MM, 24h, New York local time
  returnDate: string
  returnTime: string
  airportCode: AirportCode | ''
  airportDirection: AirportDirection | ''
  flightNumber: string
  sightseeingAfterPickup: boolean
  adults: number
  children: number
  luggage: number
  destinations: string[]
  interests: Interest[]
  travelPace: TravelPace | ''
  budget: string
  accommodation: string
  fullName: string
  email: string
  phone: string
  notes: string
  routeDistanceMiles: number | null
  routeDurationMinutes: number | null
  itinerary: ItineraryDay[] | null
}

export const emptyBooking: BookingDraft = {
  bookingType: 'day_trip',
  tourSlug: '',
  experienceSlug: '',
  tripType: 'one_way',
  durationType: 'full_day',
  tripDays: 4,
  pickupAddress: '',
  pickupPlaceId: '',
  dropoffAddress: '',
  dropoffPlaceId: '',
  additionalStops: [],
  pickupDate: '',
  pickupTime: '',
  returnDate: '',
  returnTime: '',
  airportCode: '',
  airportDirection: '',
  flightNumber: '',
  sightseeingAfterPickup: false,
  adults: 1,
  children: 0,
  luggage: 0,
  destinations: [],
  interests: [],
  travelPace: '',
  budget: '',
  accommodation: '',
  fullName: '',
  email: '',
  phone: '',
  notes: '',
  routeDistanceMiles: null,
  routeDurationMinutes: null,
  itinerary: null,
}

export interface BookingTypeInfo {
  label: string
  short: string
  description: string
  group: 'travel' | 'ride'
}

/** Order matters: this is the order customers choose from on /book. */
export const bookingTypes: Record<BookingType, BookingTypeInfo> = {
  day_trip: { label: 'Private day trip', short: 'Day trip', description: 'A half or full day out with your own SUV and driver-host.', group: 'travel' },
  two_day: {
    label: 'Two-day private tour',
    short: '2-day tour',
    description: 'Two days, one overnight — city plus countryside, or a coastal weekend.',
    group: 'travel',
  },
  three_day: {
    label: 'Three-day road trip',
    short: '3-day trip',
    description: 'Room for a longer drive: DC, the Poconos, the Hudson Valley and more.',
    group: 'travel',
  },
  multi_day: {
    label: 'Custom multi-day journey',
    short: 'Multi-day',
    description: 'Four days or more, planned around rest stops and overnight stays.',
    group: 'travel',
  },
  airport_transfer: {
    label: 'Airport transfer',
    short: 'Airport',
    description: 'EWR, JFK, LGA or PHL — with optional sightseeing after pickup.',
    group: 'ride',
  },
  point_to_point: { label: 'Point-to-point private ride', short: 'Private ride', description: 'One private ride from A to B, near or far.', group: 'ride' },
  local_ride: { label: 'Local ride', short: 'Local ride', description: 'A quick ride around town — shopping, appointments, stations.', group: 'ride' },
  custom_itinerary: { label: 'Custom itinerary', short: 'Itinerary', description: 'A day-by-day plan you built in the trip planner.', group: 'travel' },
}

/** The six options offered first on the booking page (spec order). */
export const primaryBookingTypes: BookingType[] = ['day_trip', 'two_day', 'three_day', 'multi_day', 'airport_transfer', 'point_to_point']

export const isRideType = (t: BookingType) => t === 'local_ride' || t === 'point_to_point' || t === 'airport_transfer'
export const isMultiDayType = (t: BookingType) => t === 'two_day' || t === 'three_day' || t === 'multi_day'

export function tripDaysFor(b: Pick<BookingDraft, 'bookingType' | 'tripDays' | 'itinerary'>): number {
  switch (b.bookingType) {
    case 'two_day':
      return 2
    case 'three_day':
      return 3
    case 'multi_day':
      return Math.max(2, b.tripDays)
    case 'custom_itinerary':
      return Math.max(1, b.itinerary?.length ?? 1)
    default:
      return 1
  }
}

export const tripTypeLabels: Record<TripType, string> = { one_way: 'One way', round_trip: 'Round trip' }
export const durationLabels: Record<DurationType, string> = { half_day: 'Half day', full_day: 'Full day' }
export const paceLabels: Record<TravelPace, string> = { relaxed: 'Relaxed', balanced: 'Balanced', packed: 'Explore as much as possible' }
export const airportDirectionLabels: Record<AirportDirection, string> = { pickup: 'Pick me up at the airport', dropoff: 'Take me to the airport' }
export const airportNames: Record<AirportCode, string> = {
  EWR: 'Newark Liberty International Airport (EWR)',
  JFK: 'John F. Kennedy International Airport (JFK)',
  LGA: 'LaGuardia Airport (LGA)',
  PHL: 'Philadelphia International Airport (PHL)',
}

export const LIMITS = { adults: [1, 50], children: [0, 30], luggage: [0, 40], notes: 1000, stops: 10 } as const

export type BookingErrors = Partial<Record<keyof BookingDraft, string>>

export const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/

export function isValidPhone(phone: string): boolean {
  const digits = phone.replace(/\D/g, '')
  return /^[+\d\s().-]+$/.test(phone.trim()) && digits.length >= 7 && digits.length <= 15
}

/** Current date and time in New York, regardless of the visitor's own time zone. */
export function nowInNewYork(now: Date = new Date()): { date: string; time: string } {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'America/New_York',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).formatToParts(now)
  const get = (t: string) => parts.find((p) => p.type === t)?.value ?? ''
  return { date: `${get('year')}-${get('month')}-${get('day')}`, time: `${get('hour')}:${get('minute')}` }
}

export function addDays(date: string, days: number): string {
  const [y, m, d] = date.split('-').map(Number)
  const dt = new Date(Date.UTC(y, m - 1, d + days, 12))
  return dt.toISOString().slice(0, 10)
}

const stamp = (date: string, time: string) => `${date}T${time}`

/** 1 = trip details, 2 = travelers & preferences, 3 = contact. */
export type BookingStep = 1 | 2 | 3

/** Validates the fields that belong to one step of a booking form. */
export function validateStep(step: BookingStep, b: BookingDraft, now: Date = new Date()): BookingErrors {
  const e: BookingErrors = {}
  const ride = isRideType(b.bookingType)
  if (step === 1) {
    if (b.pickupAddress.trim().length < 3) e.pickupAddress = ride ? 'Enter a pickup address.' : 'Enter where we should start.'
    if (ride && b.dropoffAddress.trim().length < 3) e.dropoffAddress = 'Enter a destination address.'
    if (!/^\d{4}-\d{2}-\d{2}$/.test(b.pickupDate)) e.pickupDate = ride ? 'Choose a pickup date.' : 'Choose a travel date.'
    if (!/^\d{2}:\d{2}$/.test(b.pickupTime)) e.pickupTime = 'Choose a pickup time.'
    if (!e.pickupDate && !e.pickupTime) {
      const ny = nowInNewYork(now)
      if (stamp(b.pickupDate, b.pickupTime) <= stamp(ny.date, ny.time)) e.pickupDate = 'Pickup must be in the future (New York time).'
    }
    if (ride && b.tripType === 'round_trip') {
      if (!/^\d{4}-\d{2}-\d{2}$/.test(b.returnDate)) e.returnDate = 'Choose a return date.'
      if (!/^\d{2}:\d{2}$/.test(b.returnTime)) e.returnTime = 'Choose a return time.'
      if (!e.returnDate && !e.returnTime && !e.pickupDate && stamp(b.returnDate, b.returnTime) <= stamp(b.pickupDate, b.pickupTime)) {
        e.returnDate = 'Return must be after the pickup.'
      }
    }
    if (b.bookingType === 'airport_transfer') {
      if (!b.airportCode) e.airportCode = 'Choose an airport.'
      if (!b.airportDirection) e.airportDirection = 'Choose pickup or drop-off.'
    }
    if (b.flightNumber && !/^[A-Za-z0-9 -]{2,10}$/.test(b.flightNumber.trim())) e.flightNumber = 'Use letters and numbers only, e.g. UA 1234.'
    if (b.bookingType === 'multi_day' && (!Number.isInteger(b.tripDays) || b.tripDays < 2 || b.tripDays > 21)) e.tripDays = 'Choose between 2 and 21 days.'
    if (b.additionalStops.some((s) => s.trim().length > 0 && s.trim().length < 2)) e.additionalStops = 'Enter each stop’s address or name.'
    if (b.additionalStops.length > LIMITS.stops) e.additionalStops = `Up to ${LIMITS.stops} extra stops.`
    if (b.bookingType === 'custom_itinerary' && !b.itinerary?.length) e.itinerary = 'Add at least one day to your itinerary.'
  }
  if (step === 2) {
    const inRange = (n: number, [min, max]: readonly [number, number]) => Number.isInteger(n) && n >= min && n <= max
    if (!inRange(b.adults, LIMITS.adults)) e.adults = `At least ${LIMITS.adults[0]} adult is needed.`
    if (!inRange(b.children, LIMITS.children)) e.children = 'Enter a valid number of children.'
    if (!inRange(b.luggage, LIMITS.luggage)) e.luggage = 'Enter a valid number of bags.'
  }
  if (step === 3) {
    if (b.fullName.trim().length < 2) e.fullName = 'Enter your full name.'
    if (b.email.trim() && !EMAIL_RE.test(b.email.trim())) e.email = 'Enter a valid email address, or leave it blank.'
    if (!isValidPhone(b.phone)) e.phone = 'Enter a phone number we can reach you on.'
    if (b.notes.length > LIMITS.notes) e.notes = `Keep instructions under ${LIMITS.notes} characters.`
  }
  return e
}

export function validateAll(b: BookingDraft, now?: Date): BookingErrors {
  return { ...validateStep(1, b, now), ...validateStep(2, b, now), ...validateStep(3, b, now) }
}

export function formatDateLong(date: string): string {
  if (!date) return ''
  const [y, m, d] = date.split('-').map(Number)
  const dt = new Date(Date.UTC(y, m - 1, d, 12))
  return new Intl.DateTimeFormat('en-US', { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC' }).format(dt)
}

export function formatTime12(time: string): string {
  if (!/^\d{2}:\d{2}$/.test(time)) return time
  const [h, m] = time.split(':').map(Number)
  const suffix = h >= 12 ? 'PM' : 'AM'
  const hour = h % 12 === 0 ? 12 : h % 12
  return `${hour}:${String(m).padStart(2, '0')} ${suffix}`
}

export function passengerSummary(b: Pick<BookingDraft, 'adults' | 'children'>): string {
  const parts = [`${b.adults} adult${b.adults === 1 ? '' : 's'}`]
  if (b.children > 0) parts.push(`${b.children} child${b.children === 1 ? '' : 'ren'}`)
  return parts.join(', ')
}

export function luggageSummary(n: number): string {
  return n === 0 ? 'No bags' : `${n} bag${n === 1 ? '' : 's'}`
}

/** "Full day", "2 days", "Half day" … */
export function durationSummary(b: Pick<BookingDraft, 'bookingType' | 'durationType' | 'tripDays' | 'itinerary'>): string {
  if (isRideType(b.bookingType)) return ''
  if (b.bookingType === 'day_trip') return durationLabels[b.durationType]
  const days = tripDaysFor(b)
  return days === 1 ? 'One day' : `${days} days`
}

/** Minutes → "HH:MM" after a start time; clamps to the same day. */
export function addMinutesToTime(time: string, minutes: number): string {
  const [h, m] = time.split(':').map(Number)
  const total = Math.min(23 * 60 + 59, Math.max(0, h * 60 + m + Math.round(minutes)))
  return `${String(Math.floor(total / 60)).padStart(2, '0')}:${String(total % 60).padStart(2, '0')}`
}

/** Planned arrival time for every stop in a day, from the start time, travel and visit durations. Fixed times win. */
export function scheduleDay(day: ItineraryDay): string[] {
  let clock = day.startTime || '09:00'
  return day.stops.map((s, i) => {
    if (i > 0) clock = addMinutesToTime(clock, s.travelMinutesBefore ?? 0)
    if (s.fixedTime && /^\d{2}:\d{2}$/.test(s.fixedTime) && s.fixedTime > clock) clock = s.fixedTime
    const arrival = clock
    clock = addMinutesToTime(clock, s.durationMinutes)
    return arrival
  })
}

/** Shape sent to POST /bookings (v2 API; v1 `serviceType` payloads are still accepted by the server). */
export function toApiPayload(b: BookingDraft) {
  const ride = isRideType(b.bookingType)
  const roundTrip = ride && b.bookingType !== 'airport_transfer' && b.tripType === 'round_trip'
  const itinerary =
    b.bookingType === 'custom_itinerary' && b.itinerary
      ? {
          days: b.itinerary.map((d, i) => {
            const times = scheduleDay(d)
            return {
              dayNumber: i + 1,
              date: b.pickupDate ? addDays(b.pickupDate, i) : null,
              title: d.title.trim() || null,
              startTime: d.startTime || null,
              notes: null,
              stops: d.stops.map((s, j) => ({
                kind: s.kind,
                name: s.name.trim() || 'Stop',
                destinationSlug: s.destinationSlug,
                durationMinutes: s.durationMinutes,
                travelMinutesBefore: s.travelMinutesBefore,
                plannedTime: times[j] ?? null,
                notes: s.notes.trim() || null,
              })),
            }
          }),
        }
      : null
  return {
    bookingType: b.bookingType,
    tourSlug: !ride && b.tourSlug ? b.tourSlug : null,
    experienceSlug: !ride && b.experienceSlug ? b.experienceSlug : null,
    tripType: roundTrip ? 'round_trip' : 'one_way',
    durationType: b.bookingType === 'day_trip' ? b.durationType : null,
    tripDays: b.bookingType === 'multi_day' ? b.tripDays : null,
    pickupAddress: b.pickupAddress.trim(),
    pickupPlaceId: b.pickupPlaceId || null,
    dropoffAddress: b.dropoffAddress.trim() || null,
    dropoffPlaceId: b.dropoffPlaceId || null,
    additionalStops: b.additionalStops.map((s) => s.trim()).filter(Boolean),
    pickupDate: b.pickupDate,
    pickupTime: b.pickupTime,
    returnDate: roundTrip ? b.returnDate : null,
    returnTime: roundTrip ? b.returnTime : null,
    airportCode: b.bookingType === 'airport_transfer' ? b.airportCode || null : null,
    airportDirection: b.bookingType === 'airport_transfer' ? b.airportDirection || null : null,
    flightNumber: b.flightNumber.trim() || null,
    sightseeingAfterPickup: b.bookingType === 'airport_transfer' && b.sightseeingAfterPickup,
    adults: b.adults,
    children: b.children,
    luggage: b.luggage,
    vehiclePreference: 'suv' as const,
    fullName: b.fullName.trim(),
    email: b.email.trim() || null,
    phone: b.phone.trim(),
    notes: b.notes.trim() || null,
    destinations: ride ? [] : b.destinations,
    interests: ride ? [] : b.interests,
    travelPace: ride ? null : b.travelPace || null,
    budget: ride ? null : b.budget.trim() || null,
    accommodation: ride ? null : b.accommodation.trim() || null,
    routeDistanceMiles: b.routeDistanceMiles,
    routeDurationMinutes: b.routeDurationMinutes === null ? null : Math.round(b.routeDurationMinutes),
    itinerary,
  }
}

let idCounter = 0
export const newId = () => `s${Date.now().toString(36)}${(idCounter++).toString(36)}`
