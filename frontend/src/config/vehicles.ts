/**
 * gojerzy runs ONE private SUV with one dedicated driver-host.
 *
 * Seats, luggage space, amenities and child-seat availability are left empty
 * until the owner confirms them in Admin → Vehicle & availability — the site
 * says "confirmed when you book" instead of guessing. A real photo of the SUV
 * can be uploaded there too; until then a simple illustration is shown.
 */
export interface Vehicle {
  name: string
  description: string | null
  seats: number | null
  bags: number | null
  amenities: string[]
  childSeats: string | null
  photoUrl: string | null
  photoAlt: string | null
}

export const defaultVehicle: Vehicle = {
  name: 'Private SUV',
  description: null,
  seats: null,
  bags: null,
  amenities: [],
  childSeats: null,
  photoUrl: null,
  photoAlt: null,
}

export interface ServiceArea {
  summary: string | null
  towns: string[]
  startingPoint: { name: string; lat: number; lng: number }
}

export const defaultServiceArea: ServiceArea = {
  summary: null,
  towns: [],
  startingPoint: { name: 'Jersey City, NJ', lat: 40.7178, lng: -74.0431 },
}
