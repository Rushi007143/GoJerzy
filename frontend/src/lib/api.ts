import { site } from '../config/site'
import type { Policies } from '../config/policies'
import type { BookingDraft } from './booking'
import { toApiPayload } from './booking'

/** True when VITE_API_URL is configured. Without it, the site works as a WhatsApp/phone booking site. */
export const apiEnabled = Boolean(site.apiUrl)

export class ApiError extends Error {
  status: number
  fieldErrors: Record<string, string>
  constructor(status: number, message: string, fieldErrors: Record<string, string> = {}) {
    super(message)
    this.status = status
    this.fieldErrors = fieldErrors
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
    const d = (data ?? {}) as { error?: string; fieldErrors?: Record<string, string> }
    const fallback =
      res.status === 429 ? 'Too many requests from this device. Please wait a few minutes and try again.' : 'Something went wrong. Please try again.'
    throw new ApiError(res.status, d.error || fallback, d.fieldErrors || {})
  }
  return data as T
}

// ── Public endpoints ────────────────────────────────────────────────

export interface BookingCreated {
  reference: string
  status: string
  createdAt: string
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

export interface PublicSettings {
  contact: { phone: string | null; whatsapp: string | null; email: string | null; hours: string | null }
  policies: Partial<Policies>
}

export const getPublicSettings = (signal?: AbortSignal) => apiRequest<PublicSettings>('/public/settings', { signal })

export interface ApiTour {
  id: number
  slug: string
  name: string
  region: 'new-york' | 'new-jersey' | 'long-distance'
  summary: string | null
  duration: string | null
  startingPriceCents: number | null
  priceNote: string | null
  imageUrl: string | null
  isActive: boolean
  isFeatured: boolean
  sortOrder: number
}

export const getPublicTours = (signal?: AbortSignal) => apiRequest<{ tours: ApiTour[] }>('/public/tours', { signal })
