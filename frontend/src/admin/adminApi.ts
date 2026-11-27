import type { Policies } from '../config/policies'
import { apiRequest, type ApiTour } from '../lib/api'

export const BOOKING_STATUSES = ['new', 'pending', 'confirmed', 'completed', 'cancelled'] as const
export type BookingStatus = (typeof BOOKING_STATUSES)[number]

export const statusLabels: Record<BookingStatus, string> = {
  new: 'New',
  pending: 'Pending',
  confirmed: 'Confirmed',
  completed: 'Completed',
  cancelled: 'Cancelled',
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
  customerEmail: string
  customerPhone: string
  notes: string | null
  adminNotes: string | null
  createdAt: string
  updatedAt: string
}

export interface StatusChange {
  id: number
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
  newToday: number
  unreadMessages: number
  upcoming: AdminBooking[]
}

export interface AdminSettings {
  contact: { phone: string; whatsapp: string; email: string; hours: string }
  policies: Record<keyof Policies, string>
}

export type TourInput = Omit<ApiTour, 'id'>

export const adminApi = (token: string) => ({
  me: () => apiRequest<{ user: AdminUser }>('/admin/auth/me', { token }),
  changePassword: (currentPassword: string, newPassword: string) =>
    apiRequest<{ ok: true }>('/admin/auth/password', { method: 'POST', token, body: { currentPassword, newPassword } }),
  stats: () => apiRequest<Stats>('/admin/stats', { token }),
  bookings: (q: { status?: string; search?: string; page?: number }) => {
    const p = new URLSearchParams()
    if (q.status) p.set('status', q.status)
    if (q.search) p.set('search', q.search)
    if (q.page) p.set('page', String(q.page))
    return apiRequest<{ bookings: AdminBooking[]; total: number; page: number; pageSize: number }>(`/admin/bookings?${p.toString()}`, { token })
  },
  booking: (id: number) => apiRequest<{ booking: AdminBooking; history: StatusChange[] }>(`/admin/bookings/${id}`, { token }),
  updateBooking: (id: number, body: { status?: BookingStatus; adminNotes?: string | null; note?: string }) =>
    apiRequest<{ booking: AdminBooking; history: StatusChange[] }>(`/admin/bookings/${id}`, { method: 'PATCH', token, body }),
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
