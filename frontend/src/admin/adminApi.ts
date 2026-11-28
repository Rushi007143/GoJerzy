import type { Policies } from '../config/policies'
import { ApiError, apiRequest, type ApiExperience, type ApiTour, type ExperienceData } from '../lib/api'
import { site } from '../config/site'

export const BOOKING_STATUSES = ['new', 'pending', 'confirmed', 'completed', 'declined', 'cancelled'] as const
export type BookingStatus = (typeof BOOKING_STATUSES)[number]

export const statusLabels: Record<BookingStatus, string> = {
  new: 'New request',
  pending: 'In discussion',
  confirmed: 'Confirmed',
  completed: 'Completed',
  declined: 'Declined',
  cancelled: 'Cancelled',
}

export const BOOKING_CATEGORIES = ['local_ride', 'day_trip', 'multi_day', 'custom_trip', 'airport_transfer'] as const
export type BookingCategory = (typeof BOOKING_CATEGORIES)[number]
export const categoryLabels: Record<BookingCategory, string> = {
  local_ride: 'Local rides',
  day_trip: 'Private day trips',
  multi_day: 'Multi-day tours',
  custom_trip: 'Custom travel experiences',
  airport_transfer: 'Airport transfers',
}

export interface AdminUser {
  id: number
  email: string
  name: string | null
}

export interface AdminBooking {
  id: number
  reference: string
  status: BookingStatus
  serviceType: string
  bookingType: string
  category: BookingCategory
  tourSlug: string | null
  tripType: 'one_way' | 'round_trip'
  pickupAddress: string
  dropoffAddress: string
  pickupDate: string
  pickupTime: string
  returnDate: string | null
  returnTime: string | null
  flightNumber: string | null
  adults: number
  children: number
  luggage: number
  vehiclePreference: string
  customerName: string
  customerEmail: string | null
  customerPhone: string
  notes: string | null
  adminNotes: string | null
  createdAt: string
  updatedAt: string
  durationType: string | null
  tripDays: number
  endDate: string | null
  destinations: string[]
  interests: string[]
  travelPace: string | null
  budget: string | null
  accommodation: string | null
  additionalStops: string[]
  airportCode: string | null
  airportDirection: string | null
  sightseeingAfterPickup: boolean
  experienceSlug: string | null
  routeDistanceMiles: number | null
  routeDurationMinutes: number | null
  fareEstimateCents: number | null
  statusReason: string | null
}

export interface Reservation {
  id: number
  label: string | null
  active: boolean
  startsAt: string
  endsAt: string
  blockedFrom: string
  blockedUntil: string
}

export interface Quote {
  id: number
  bookingId: number
  amountCents: number
  depositCents: number | null
  inclusions: string | null
  exclusions: string | null
  notes: string | null
  validUntil: string | null
  status: 'draft' | 'sent' | 'accepted' | 'declined' | 'withdrawn'
  createdAt: string
  sentAt: string | null
  respondedAt: string | null
}

export interface ItineraryOut {
  days: {
    dayNumber: number
    date: string | null
    title: string | null
    startTime: string | null
    notes: string | null
    stops: {
      kind: string
      name: string
      destinationSlug: string | null
      durationMinutes: number | null
      travelMinutesBefore: number | null
      plannedTime: string | null
      notes: string | null
    }[]
  }[]
}

export interface BookingDetail {
  booking: AdminBooking
  history: StatusChange[]
  quotes: Quote[]
  reservations: Reservation[]
  itinerary: ItineraryOut | null
  emailed?: boolean
}

export interface ScheduleEntry {
  id: number
  kind: 'booking' | 'maintenance' | 'personal' | 'rest' | 'other'
  label: string | null
  active: boolean
  note: string | null
  bookingId: number | null
  reference: string | null
  status: BookingStatus | null
  category: BookingCategory | null
  customerName: string | null
  startsAt: string
  endsAt: string
  blockedFrom: string
  blockedUntil: string
}

export interface ScheduleConflict {
  id: number
  kind: string
  label: string | null
  reference: string | null
  status: string | null
  startsAt: string
  endsAt: string
}

export interface Operations {
  vehicle: {
    name: string
    description: string
    seats: number | null
    bags: number | null
    amenities: string[]
    childSeats: string
    photoUrl: string
    photoAlt: string
  }
  availability: {
    bufferMinutes: number
    localRideMinutes: number
    airportTransferMinutes: number
    extraStopMinutes: number
    halfDayHours: number
    fullDayHours: number
    multiDayEndTime: string
    restAfterMultiDayHours: number
    maxHoursPerDay: number
    showPublicAvailability: boolean
  }
  serviceArea: { summary: string; towns: string[]; startingPointName: string; startingPointLat: number; startingPointLng: number }
}

type Cents = number | null
export interface Pricing {
  local: {
    showEstimate: boolean
    baseFareCents: Cents
    minimumFareCents: Cents
    perMileCents: Cents
    perMinuteCents: Cents
    waitingPerMinuteCents: Cents
    extraStopCents: Cents
    nightSurchargePercent: number | null
    nightStart: string
    nightEnd: string
    longDistanceMiles: number | null
    longDistancePerMileCents: Cents
    specialTripNote: string
  }
  tours: {
    showPrices: boolean
    halfDayCents: Cents
    fullDayCents: Cents
    twoDayCents: Cents
    threeDayCents: Cents
    airportTransferFromCents: Cents
    pointToPointFromCents: Cents
    additionalHourCents: Cents
    additionalMileCents: Cents
    additionalStopCents: Cents
    customNote: string
    specialDestinationNote: string
  }
  inclusions: string[]
  exclusions: string[]
}

export interface StatusChange {
  id: number
  eventType: 'status' | 'note' | 'quote' | 'message' | 'reservation'
  fromStatus: BookingStatus | null
  toStatus: BookingStatus
  note: string | null
  changedBy: string | null
  createdAt: string
}

export interface ContactMessage {
  id: number
  name: string
  email: string
  phone: string | null
  subject: string
  message: string
  isRead: boolean
  createdAt: string
}

export interface Stats {
  byStatus: Record<BookingStatus, number>
  openByCategory: Record<BookingCategory, number>
  newToday: number
  unreadMessages: number
  upcoming: AdminBooking[]
}

export interface AdminSettings {
  contact: { phone: string; whatsapp: string; email: string; hours: string }
  policies: Record<keyof Policies, string>
}

export type TourInput = Omit<ApiTour, 'id'>
export type ExperienceInput = Omit<ApiExperience, 'id'>
export type { ExperienceData }

/** Uploads a JPEG, PNG or WebP image as the raw request body. */
async function uploadImage(token: string, file: File): Promise<string> {
  if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) throw new ApiError(415, 'Choose a JPEG, PNG or WebP image.')
  if (file.size > 5 * 1024 * 1024) throw new ApiError(413, 'Images can be up to 5 MB.')
  const res = await fetch(`${site.apiUrl}/admin/uploads`, {
    method: 'POST',
    headers: { 'Content-Type': file.type, Authorization: `Bearer ${token}` },
    body: file,
  })
  const data = (await res.json().catch(() => ({}))) as { url?: string; error?: string }
  if (!res.ok || !data.url) throw new ApiError(res.status, data.error || 'Upload failed.')
  return data.url
}

export const adminApi = (token: string) => ({
  me: () => apiRequest<{ user: AdminUser }>('/admin/auth/me', { token }),
  changePassword: (currentPassword: string, newPassword: string) =>
    apiRequest<{ ok: true }>('/admin/auth/password', { method: 'POST', token, body: { currentPassword, newPassword } }),
  stats: () => apiRequest<Stats>('/admin/stats', { token }),
  bookings: (q: { status?: string; category?: string; search?: string; page?: number }) => {
    const p = new URLSearchParams()
    if (q.status) p.set('status', q.status)
    if (q.category) p.set('category', q.category)
    if (q.search) p.set('search', q.search)
    if (q.page) p.set('page', String(q.page))
    return apiRequest<{ bookings: AdminBooking[]; total: number; page: number; pageSize: number }>(`/admin/bookings?${p.toString()}`, { token })
  },
  booking: (id: number) => apiRequest<BookingDetail>(`/admin/bookings/${id}`, { token }),
  updateBooking: (id: number, body: { status?: BookingStatus; adminNotes?: string | null; note?: string; reason?: string; notifyCustomer?: boolean }) =>
    apiRequest<BookingDetail>(`/admin/bookings/${id}`, { method: 'PATCH', token, body }),
  setReservations: (id: number, windows: { label?: string | null; startsAt: string; endsAt: string }[]) =>
    apiRequest<BookingDetail>(`/admin/bookings/${id}/reservations`, { method: 'PUT', token, body: { windows } }),
  createQuote: (
    id: number,
    q: {
      amountCents: number
      depositCents: number | null
      inclusions: string | null
      exclusions: string | null
      notes: string | null
      validUntil: string | null
    },
  ) => apiRequest<BookingDetail>(`/admin/bookings/${id}/quotes`, { method: 'POST', token, body: q }),
  updateQuote: (id: number, status: Quote['status'], sendEmail = false) =>
    apiRequest<BookingDetail>(`/admin/quotes/${id}`, { method: 'PATCH', token, body: { status, sendEmail } }),
  schedule: (from: string, to: string) => apiRequest<{ entries: ScheduleEntry[] }>(`/admin/schedule?from=${from}&to=${to}`, { token }),
  checkSchedule: (startsAt: string, endsAt: string) =>
    apiRequest<{ conflicts: ScheduleConflict[] }>(`/admin/schedule/check?startsAt=${startsAt}&endsAt=${endsAt}`, { token }),
  createBlock: (b: { kind: string; startsAt: string; endsAt: string; note: string | null }) =>
    apiRequest<{ id: number }>('/admin/schedule/blocks', { method: 'POST', token, body: b }),
  deleteBlock: (id: number) => apiRequest<{ ok: true }>(`/admin/schedule/blocks/${id}`, { method: 'DELETE', token }),
  experiences: () => apiRequest<{ experiences: ApiExperience[] }>('/admin/experiences', { token }),
  createExperience: (e: ExperienceInput) => apiRequest<{ experience: ApiExperience }>('/admin/experiences', { method: 'POST', token, body: e }),
  updateExperience: (id: number, e: ExperienceInput) =>
    apiRequest<{ experience: ApiExperience }>(`/admin/experiences/${id}`, { method: 'PUT', token, body: e }),
  deleteExperience: (id: number) => apiRequest<{ ok: true }>(`/admin/experiences/${id}`, { method: 'DELETE', token }),
  operations: () => apiRequest<Operations>('/admin/operations', { token }),
  saveOperations: (o: Operations) => apiRequest<Operations>('/admin/operations', { method: 'PUT', token, body: o }),
  pricing: () => apiRequest<Pricing>('/admin/pricing', { token }),
  savePricing: (p: Pricing) => apiRequest<Pricing>('/admin/pricing', { method: 'PUT', token, body: p }),
  upload: (file: File) => uploadImage(token, file),
  messages: (unreadOnly = false) => apiRequest<{ messages: ContactMessage[] }>(`/admin/messages${unreadOnly ? '?unread=true' : ''}`, { token }),
  markMessage: (id: number, isRead: boolean) => apiRequest<{ message: ContactMessage }>(`/admin/messages/${id}`, { method: 'PATCH', token, body: { isRead } }),
  tours: () => apiRequest<{ tours: ApiTour[] }>('/admin/tours', { token }),
  createTour: (t: TourInput) => apiRequest<{ tour: ApiTour }>('/admin/tours', { method: 'POST', token, body: t }),
  updateTour: (id: number, t: TourInput) => apiRequest<{ tour: ApiTour }>(`/admin/tours/${id}`, { method: 'PUT', token, body: t }),
  deleteTour: (id: number) => apiRequest<{ ok: true }>(`/admin/tours/${id}`, { method: 'DELETE', token }),
  settings: () => apiRequest<AdminSettings>('/admin/settings', { token }),
  saveSettings: (s: AdminSettings) => apiRequest<AdminSettings>('/admin/settings', { method: 'PUT', token, body: s }),
})

export type AdminApi = ReturnType<typeof adminApi>
