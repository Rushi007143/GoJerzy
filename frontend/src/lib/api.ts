import { site } from '../config/site'
import type { Policies } from '../config/policies'
import type { BookingDraft } from './booking'
import { toApiPayload } from './booking'

/** True when VITE_API_URL is configured. Without it, the site works as a WhatsApp/phone booking site. */
export const apiEnabled = Boolean(site.apiUrl)

export interface BusyPeriod {
  start: string
  end: string
}

export class ApiError extends Error {
  status: number
  fieldErrors: Record<string, string>
  /** On 409 from POST /bookings: when the SUV is already reserved (times only). */
  busy: BusyPeriod[]
  constructor(status: number, message: string, fieldErrors: Record<string, string> = {}, busy: BusyPeriod[] = []) {
    super(message)
    this.status = status
    this.fieldErrors = fieldErrors
    this.busy = busy
  }
}

interface RequestOptions {
  method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE'
  body?: unknown
  token?: string | null
  signal?: AbortSignal
}

export async function apiRequest<T>(path: string, { method = 'GET', body, token, signal }: RequestOptions = {}): Promise<T> {
  if (!apiEnabled) throw new ApiError(0, 'The booking server is not connected.')
  let res: Response
  try {
    res = await fetch(`${site.apiUrl}${path}`, {
      method,
      signal,
      headers: {
        Accept: 'application/json',
        ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}),
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: body !== undefined ? JSON.stringify(body) : undefined,
    })
  } catch (err) {
    if ((err as Error).name === 'AbortError') throw err
    throw new ApiError(0, 'We couldn’t reach the server. Check your connection and try again.')
  }
  const text = await res.text()
  let data: unknown = null
  try {
    data = text ? JSON.parse(text) : null
  } catch {
    data = null
  }
  if (!res.ok) {
    const d = (data ?? {}) as { error?: string; fieldErrors?: Record<string, string>; busy?: BusyPeriod[] }
    const fallback =
      res.status === 429 ? 'Too many requests from this device. Please wait a few minutes and try again.' : 'Something went wrong. Please try again.'
    throw new ApiError(res.status, d.error || fallback, d.fieldErrors || {}, d.busy || [])
  }
  return data as T
}

// ── Public endpoints ────────────────────────────────────────────────

export interface BookingCreated {
  reference: string
  status: string
  createdAt: string
  category?: string
}

export const createBooking = (b: BookingDraft, honeypot = '') =>
  apiRequest<BookingCreated>('/bookings', { method: 'POST', body: { ...toApiPayload(b), company: honeypot } })

export interface ContactPayload {
  name: string
  email: string
  phone: string
  subject: string
  message: string
  company?: string
}

export const sendContactMessage = (p: ContactPayload) => apiRequest<{ ok: true }>('/contact', { method: 'POST', body: p })

export interface PublicVehicle {
  name: string
  description: string | null
  seats: number | null
  bags: number | null
  amenities: string[]
  childSeats: string | null
  photoUrl: string | null
  photoAlt: string | null
}

export interface TourPrices {
  halfDayCents: number | null
  fullDayCents: number | null
  twoDayCents: number | null
  threeDayCents: number | null
  airportTransferFromCents: number | null
  pointToPointFromCents: number | null
  additionalHourCents: number | null
  additionalMileCents: number | null
  additionalStopCents: number | null
  customNote: string
  specialDestinationNote: string
}

export interface PublicSettings {
  contact: { phone: string | null; whatsapp: string | null; email: string | null; hours: string | null }
  policies: Partial<Policies>
  vehicle?: PublicVehicle
  serviceArea?: { summary: string | null; towns: string[]; startingPoint: { name: string; lat: number; lng: number } }
  availability?: { showPublicAvailability: boolean }
  pricing?: { localEstimates: boolean; tours: TourPrices | null; inclusions: string[]; exclusions: string[]; customNote: string | null }
}

export const getPublicSettings = (signal?: AbortSignal) => apiRequest<PublicSettings>('/public/settings', { signal })

export interface DestinationContent {
  description?: string[]
  whyVisit?: string
  highlights?: string[]
  activities?: string[]
  nearby?: string[]
  tips?: string[]
  bestSeason?: string
  recommendedDuration?: string
  combos?: string[]
}

export interface ApiTour {
  id: number
  slug: string
  name: string
  region: 'new-york' | 'new-jersey' | 'pennsylvania' | 'long-distance'
  summary: string | null
  duration: string | null
  startingPriceCents: number | null
  priceNote: string | null
  imageUrl: string | null
  isActive: boolean
  isFeatured: boolean
  sortOrder: number
  categories?: string[]
  location?: string | null
  latitude?: number | null
  longitude?: number | null
  officialUrl?: string | null
  officialLabel?: string | null
  imageAlt?: string | null
  content?: DestinationContent
}

export const getPublicTours = (signal?: AbortSignal) => apiRequest<{ tours: ApiTour[] }>('/public/tours', { signal })

export interface ExperienceStopData {
  name: string
  destinationSlug?: string | null
  durationMinutes?: number | null
  note?: string | null
  optional?: boolean
  walking?: boolean
  ticketed?: boolean
  transit?: boolean
}
export interface ExperienceData {
  summary?: string
  description?: string[]
  lengthLabel?: string
  minDays?: number
  maxDays?: number
  durationType?: 'half_day' | 'full_day' | null
  imageUrl?: string | null
  imageAlt?: string | null
  days?: { title: string; summary?: string | null; stops: ExperienceStopData[] }[]
  includes?: string[]
  excludes?: string[]
  goodToKnow?: string[]
}
export interface ApiExperience {
  id: number
  slug: string
  name: string
  isActive: boolean
  isFeatured: boolean
  sortOrder: number
  startingPriceCents: number | null
  data: ExperienceData | null
}

export const getPublicExperiences = (signal?: AbortSignal) => apiRequest<{ experiences: ApiExperience[] }>('/public/experiences', { signal })

export interface AvailabilityResponse {
  timezone: string
  published: boolean
  busy: BusyPeriod[]
}
export const getAvailability = (from: string, to: string, signal?: AbortSignal) =>
  apiRequest<AvailabilityResponse>(`/public/availability?from=${from}&to=${to}`, { signal })

export interface FareEstimate {
  lowCents: number
  highCents: number
  basisCents: number
  lines: { label: string; cents: number }[]
}
export const getFareEstimate = (input: { distanceMiles: number; durationMinutes: number; stops: number; pickupTime: string | null }, signal?: AbortSignal) =>
  apiRequest<{ available: boolean; estimate?: FareEstimate }>('/public/fare-estimate', { method: 'POST', body: input, signal })
