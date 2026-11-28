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
  customer_email: string | null
  customer_phone: string
  notes: string | null
  admin_notes: string | null
  created_at: Date
  updated_at: Date
  category: string
  duration_type: string | null
  trip_days: number
  end_date: string | null
  destinations: string[]
  interests: string[]
  travel_pace: string | null
  budget: string | null
  accommodation: string | null
  additional_stops: string[]
  airport_code: string | null
  airport_direction: string | null
  sightseeing_after_pickup: boolean
  experience_slug: string | null
  route_distance_miles: string | null
  route_duration_minutes: number | null
  fare_estimate_cents: number | null
  status_reason: string | null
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
  bookingType: bookingTypeOf(r.service_type),
  category: r.category,
  durationType: r.duration_type,
  tripDays: r.trip_days,
  endDate: r.end_date,
  destinations: r.destinations ?? [],
  interests: r.interests ?? [],
  travelPace: r.travel_pace,
  budget: r.budget,
  accommodation: r.accommodation,
  additionalStops: r.additional_stops ?? [],
  airportCode: r.airport_code,
  airportDirection: r.airport_direction,
  sightseeingAfterPickup: r.sightseeing_after_pickup,
  experienceSlug: r.experience_slug,
  routeDistanceMiles: r.route_distance_miles === null ? null : Number(r.route_distance_miles),
  routeDurationMinutes: r.route_duration_minutes,
  fareEstimateCents: r.fare_estimate_cents,
  statusReason: r.status_reason,
})

const legacyTypes: Record<string, string> = {
  airport: 'airport_transfer',
  local: 'point_to_point',
  intercity: 'point_to_point',
  family_group: 'point_to_point',
  corporate_event: 'point_to_point',
  private_tour: 'day_trip',
  hourly: 'day_trip',
}
/** v1 bookings stored a service type; v2 stores the booking type in the same column. */
export const bookingTypeOf = (serviceType: string) => legacyTypes[serviceType] ?? serviceType

export type Booking = ReturnType<typeof toBooking>

export const toHistory = (r: {
  id: number
  event_type?: string
  from_status: string | null
  to_status: string
  note: string | null
  changed_by_email: string | null
  created_at: Date
}) => ({
  id: r.id,
  eventType: r.event_type ?? 'status',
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
  categories?: string[]
  location?: string | null
  latitude?: number | null
  longitude?: number | null
  official_url?: string | null
  official_label?: string | null
  image_alt?: string | null
  content?: Record<string, unknown>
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
  categories: r.categories ?? [],
  location: r.location ?? null,
  latitude: r.latitude ?? null,
  longitude: r.longitude ?? null,
  officialUrl: r.official_url ?? null,
  officialLabel: r.official_label ?? null,
  imageAlt: r.image_alt ?? null,
  content: r.content ?? {},
})

export const toQuote = (r: {
  id: number
  booking_id: number
  amount_cents: number
  deposit_cents: number | null
  inclusions: string | null
  exclusions: string | null
  notes: string | null
  valid_until: string | null
  status: string
  created_at: Date
  sent_at: Date | null
  responded_at: Date | null
}) => ({
  id: r.id,
  bookingId: r.booking_id,
  amountCents: r.amount_cents,
  depositCents: r.deposit_cents,
  inclusions: r.inclusions,
  exclusions: r.exclusions,
  notes: r.notes,
  validUntil: r.valid_until,
  status: r.status,
  createdAt: iso(r.created_at),
  sentAt: r.sent_at ? iso(r.sent_at) : null,
  respondedAt: r.responded_at ? iso(r.responded_at) : null,
})
export type Quote = ReturnType<typeof toQuote>

export const toExperience = (r: {
  id: number
  slug: string
  name: string
  is_active: boolean
  is_featured: boolean
  sort_order: number
  starting_price_cents: number | null
  data: Record<string, unknown>
}) => ({
  id: r.id,
  slug: r.slug,
  name: r.name,
  isActive: r.is_active,
  isFeatured: r.is_featured,
  sortOrder: r.sort_order,
  startingPriceCents: r.starting_price_cents,
  data: r.data && Object.keys(r.data).length ? r.data : null,
})
