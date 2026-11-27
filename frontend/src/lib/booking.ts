import { serviceTypes, type ServiceType } from '../content/services'
import type { VehicleId } from '../config/vehicles'

export type TripType = 'one_way' | 'round_trip'
export type VehiclePreference = VehicleId | 'no_preference'

export interface BookingDraft {
  serviceType: ServiceType
  tourSlug: string
  tripType: TripType
  pickupAddress: string
  pickupPlaceId: string
  dropoffAddress: string
  dropoffPlaceId: string
  pickupDate: string // YYYY-MM-DD, New York local date
  pickupTime: string // HH:MM, 24h, New York local time
  returnDate: string
  returnTime: string
  flightNumber: string
  adults: number
  children: number
  luggage: number
  vehiclePreference: VehiclePreference
  fullName: string
  email: string
  phone: string
  notes: string
}

export const emptyBooking: BookingDraft = {
  serviceType: 'local',
  tourSlug: '',
  tripType: 'one_way',
  pickupAddress: '',
  pickupPlaceId: '',
  dropoffAddress: '',
  dropoffPlaceId: '',
  pickupDate: '',
  pickupTime: '',
  returnDate: '',
  returnTime: '',
  flightNumber: '',
  adults: 1,
  children: 0,
  luggage: 0,
  vehiclePreference: 'no_preference',
  fullName: '',
  email: '',
  phone: '',
  notes: '',
}

export const tripTypeLabels: Record<TripType, string> = { one_way: 'One way', round_trip: 'Round trip' }

export const vehicleLabels: Record<VehiclePreference, string> = {
  suv: 'SUV',
  family_van: 'Family van',
  no_preference: 'No preference',
}

export const serviceLabel = (t: ServiceType) => serviceTypes[t]

export const LIMITS = { adults: [1, 50], children: [0, 30], luggage: [0, 40], notes: 1000 } as const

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

const stamp = (date: string, time: string) => `${date}T${time}`

export type BookingStep = 1 | 2 | 3

/** Validates the fields that belong to one step of the booking form. */
export function validateStep(step: BookingStep, b: BookingDraft, now: Date = new Date()): BookingErrors {
  const e: BookingErrors = {}
  if (step === 1) {
    if (b.pickupAddress.trim().length < 3) e.pickupAddress = 'Enter a pickup address.'
    if (b.dropoffAddress.trim().length < 3) e.dropoffAddress = 'Enter a destination address.'
    if (!/^\d{4}-\d{2}-\d{2}$/.test(b.pickupDate)) e.pickupDate = 'Choose a pickup date.'
    if (!/^\d{2}:\d{2}$/.test(b.pickupTime)) e.pickupTime = 'Choose a pickup time.'
    if (!e.pickupDate && !e.pickupTime) {
      const ny = nowInNewYork(now)
      if (stamp(b.pickupDate, b.pickupTime) <= stamp(ny.date, ny.time)) {
        e.pickupDate = 'Pickup must be in the future (New York time).'
      }
    }
    if (b.tripType === 'round_trip') {
      if (!/^\d{4}-\d{2}-\d{2}$/.test(b.returnDate)) e.returnDate = 'Choose a return date.'
      if (!/^\d{2}:\d{2}$/.test(b.returnTime)) e.returnTime = 'Choose a return time.'
      if (!e.returnDate && !e.returnTime && !e.pickupDate && stamp(b.returnDate, b.returnTime) <= stamp(b.pickupDate, b.pickupTime)) {
        e.returnDate = 'Return must be after the pickup.'
      }
    }
    if (b.flightNumber && !/^[A-Za-z0-9 -]{2,10}$/.test(b.flightNumber.trim())) {
      e.flightNumber = 'Use letters and numbers only, e.g. UA 1234.'
    }
  }
  if (step === 2) {
    const inRange = (n: number, [min, max]: readonly [number, number]) => Number.isInteger(n) && n >= min && n <= max
    if (!inRange(b.adults, LIMITS.adults)) e.adults = `At least ${LIMITS.adults[0]} adult is needed.`
    if (!inRange(b.children, LIMITS.children)) e.children = 'Enter a valid number of children.'
    if (!inRange(b.luggage, LIMITS.luggage)) e.luggage = 'Enter a valid number of bags.'
  }
  if (step === 3) {
    if (b.fullName.trim().length < 2) e.fullName = 'Enter your full name.'
    if (!EMAIL_RE.test(b.email.trim())) e.email = 'Enter a valid email address.'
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

/** Shape sent to POST /bookings. */
export function toApiPayload(b: BookingDraft) {
  return {
    serviceType: b.serviceType,
    tourSlug: b.tourSlug || null,
    tripType: b.tripType,
    pickupAddress: b.pickupAddress.trim(),
    pickupPlaceId: b.pickupPlaceId || null,
    dropoffAddress: b.dropoffAddress.trim(),
    dropoffPlaceId: b.dropoffPlaceId || null,
    pickupDate: b.pickupDate,
    pickupTime: b.pickupTime,
    returnDate: b.tripType === 'round_trip' ? b.returnDate : null,
    returnTime: b.tripType === 'round_trip' ? b.returnTime : null,
    flightNumber: b.flightNumber.trim() || null,
    adults: b.adults,
    children: b.children,
    luggage: b.luggage,
    vehiclePreference: b.vehiclePreference,
    fullName: b.fullName.trim(),
    email: b.email.trim(),
    phone: b.phone.trim(),
    notes: b.notes.trim() || null,
  }
}
