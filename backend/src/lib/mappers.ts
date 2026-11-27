/* Database rows → API shapes (camelCase, HH:MM times). */

const hhmm = (t: string | null) => (t ? t.slice(0, 5) : null)
const iso = (d: Date | string) => (d instanceof Date ? d.toISOString() : d)

export interface BookingRow {
  id: number
  reference: string
  status: string
  service_type: string
  tour_slug: string | null
  trip_type: string
  pickup_address: string
  dropoff_address: string
  pickup_date: string
  pickup_time: string
  return_date: string | null
  return_time: string | null
  flight_number: string | null
  adults: number
  children: number
  luggage: number
  vehicle_preference: string
  customer_name: string
  customer_email: string
  customer_phone: string
  notes: string | null
  admin_notes: string | null
  created_at: Date
  updated_at: Date
}

export const toBooking = (r: BookingRow) => ({
  id: r.id,
  reference: r.reference,
  status: r.status,
  serviceType: r.service_type,
  tourSlug: r.tour_slug,
  tripType: r.trip_type,
  pickupAddress: r.pickup_address,
  dropoffAddress: r.dropoff_address,
  pickupDate: r.pickup_date,
  pickupTime: hhmm(r.pickup_time)!,
  returnDate: r.return_date,
  returnTime: hhmm(r.return_time),
  flightNumber: r.flight_number,
  adults: r.adults,
  children: r.children,
  luggage: r.luggage,
  vehiclePreference: r.vehicle_preference,
  customerName: r.customer_name,
  customerEmail: r.customer_email,
  customerPhone: r.customer_phone,
  notes: r.notes,
  adminNotes: r.admin_notes,
  createdAt: iso(r.created_at),
  updatedAt: iso(r.updated_at),
})

export type Booking = ReturnType<typeof toBooking>

export const toHistory = (r: {
  id: number
  from_status: string | null
  to_status: string
  note: string | null
  changed_by_email: string | null
  created_at: Date
}) => ({
  id: r.id,
  fromStatus: r.from_status,
  toStatus: r.to_status,
  note: r.note,
  changedBy: r.changed_by_email,
  createdAt: iso(r.created_at),
})

export const toMessage = (r: {
  id: number
  name: string
  email: string
  phone: string | null
  subject: string
  message: string
  is_read: boolean
  created_at: Date
}) => ({
  id: r.id,
  name: r.name,
  email: r.email,
  phone: r.phone,
  subject: r.subject,
  message: r.message,
  isRead: r.is_read,
  createdAt: iso(r.created_at),
})

export interface TourRow {
  id: number
  slug: string
  name: string
  region: string
  summary: string | null
  duration: string | null
  starting_price_cents: number | null
  price_note: string | null
  image_url: string | null
  is_active: boolean
  is_featured: boolean
  sort_order: number
}

export const toTour = (r: TourRow) => ({
  id: r.id,
  slug: r.slug,
  name: r.name,
  region: r.region,
  summary: r.summary,
  duration: r.duration,
  startingPriceCents: r.starting_price_cents,
  priceNote: r.price_note,
  imageUrl: r.image_url,
  isActive: r.is_active,
  isFeatured: r.is_featured,
  sortOrder: r.sort_order,
})
