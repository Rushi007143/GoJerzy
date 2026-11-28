import type { Db } from '../db/pool.js'
import { operationsSchema, pricingSchema, type Operations, type Pricing } from '../lib/schemas.js'

/* Vehicle / availability / service-area settings and pricing, stored in the settings table. */

async function read<T>(db: Db, key: string, parse: (v: unknown) => T): Promise<T> {
  const { rows } = await db.query<{ value: unknown }>('SELECT value FROM settings WHERE key = $1', [key])
  return parse(rows[0]?.value ?? {})
}

async function write(db: Db, key: string, value: unknown, adminId: number) {
  await db.query(
    `INSERT INTO settings (key, value, updated_by) VALUES ($1, $2, $3)
     ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value, updated_by = EXCLUDED.updated_by, updated_at = now()`,
    [key, JSON.stringify(value), adminId],
  )
}

const safeParse =
  <T>(schema: { safeParse: (v: unknown) => { success: boolean; data?: T } }, fallback: () => T) =>
  (v: unknown): T => {
    const r = schema.safeParse(v)
    return r.success ? (r.data as T) : fallback()
  }

export const defaultOperations = (): Operations => operationsSchema.parse({})
export const defaultPricing = (): Pricing => pricingSchema.parse({})

export const getOperations = (db: Db) => read(db, 'operations', safeParse<Operations>(operationsSchema, defaultOperations))
export const getPricing = (db: Db) => read(db, 'pricing', safeParse<Pricing>(pricingSchema, defaultPricing))

export async function saveOperations(db: Db, value: Operations, adminId: number) {
  await write(db, 'operations', value, adminId)
  return value
}
export async function savePricing(db: Db, value: Pricing, adminId: number) {
  await write(db, 'pricing', value, adminId)
  return value
}

/** What the website may show: vehicle facts that were set, service area, published prices. */
export function publicOperations(ops: Operations, pricing: Pricing) {
  const v = ops.vehicle
  return {
    vehicle: {
      name: v.name,
      description: v.description || null,
      seats: v.seats,
      bags: v.bags,
      amenities: v.amenities,
      childSeats: v.childSeats || null,
      photoUrl: v.photoUrl || null,
      photoAlt: v.photoAlt || null,
    },
    serviceArea: {
      summary: ops.serviceArea.summary || null,
      towns: ops.serviceArea.towns,
      startingPoint: { name: ops.serviceArea.startingPointName, lat: ops.serviceArea.startingPointLat, lng: ops.serviceArea.startingPointLng },
    },
    availability: { showPublicAvailability: ops.availability.showPublicAvailability },
    pricing: {
      localEstimates: pricing.local.showEstimate && (pricing.local.baseFareCents !== null || pricing.local.perMileCents !== null),
      tours: pricing.tours.showPrices
        ? {
            halfDayCents: pricing.tours.halfDayCents,
            fullDayCents: pricing.tours.fullDayCents,
            twoDayCents: pricing.tours.twoDayCents,
            threeDayCents: pricing.tours.threeDayCents,
            airportTransferFromCents: pricing.tours.airportTransferFromCents,
            pointToPointFromCents: pricing.tours.pointToPointFromCents,
          }
        : null,
      inclusions: pricing.inclusions,
      exclusions: pricing.exclusions,
      customNote: pricing.tours.customNote || null,
    },
  }
}
