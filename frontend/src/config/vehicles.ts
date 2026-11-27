/**
 * Vehicle types shown in the vehicle showcase and booking form.
 * Only list vehicle types the business can actually provide.
 * Set seats / bags once confirmed for your vehicles; while null, the site
 * says capacity is confirmed at booking instead of guessing.
 * Add `photo` (a URL or /images/... path) to show your real vehicle.
 */
export type VehicleId = 'suv' | 'family_van'

export interface VehicleType {
  id: VehicleId
  name: string
  description: string
  goodFor: string[]
  seats: number | null
  bags: number | null
  photo: string | null
}

export const vehicles: VehicleType[] = [
  {
    id: 'suv',
    name: 'SUV',
    description: 'A comfortable, private SUV for airport runs, city rides and day trips — room to stretch out, with space behind for your bags.',
    goodFor: ['Solo travelers and couples', 'Small families', 'Business travel'],
    seats: null,
    bags: null,
    photo: null,
  },
  {
    id: 'family_van',
    name: 'Family van',
    description: 'More room for bigger families and groups — easier to load strollers, car seats and a full set of suitcases.',
    goodFor: ['Families with kids', 'Groups traveling together', 'Extra luggage'],
    seats: null,
    bags: null,
    photo: null,
  },
]
