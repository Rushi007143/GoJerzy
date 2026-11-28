import { loadMapsLibrary, placesEnabled } from './googlePlaces'
import type { LatLng } from './geo'

/**
 * Driving distance and time from Google Maps (Routes library of the Maps
 * JavaScript API). Needs VITE_GOOGLE_MAPS_API_KEY with the Routes API enabled.
 * Returns null when Maps isn't configured or the route can't be computed —
 * callers then show straight-line distance instead.
 */
export type Waypoint = string | LatLng

export interface RouteLeg {
  distanceMiles: number
  durationMinutes: number
}
export interface RouteResult {
  distanceMiles: number
  durationMinutes: number
  legs: RouteLeg[]
  /** Draws the route on a google.maps.Map. */
  draw?: (map: unknown) => void
}

interface RouteLib {
  Route: {
    computeRoutes(req: Record<string, unknown>): Promise<{
      routes?: {
        distanceMeters?: number
        durationMillis?: number
        legs?: { distanceMeters?: number; durationMillis?: number }[]
        createPolylines?: () => { setMap(map: unknown): void }[]
      }[]
    }>
  }
}

export const routesEnabled = placesEnabled

const METERS_PER_MILE = 1609.344
const cache = new Map<string, Promise<RouteResult | null>>()

const toLocation = (w: Waypoint) => (typeof w === 'string' ? w : { lat: w.lat, lng: w.lng })

export function computeDrivingRoute(points: Waypoint[]): Promise<RouteResult | null> {
  if (!routesEnabled || points.length < 2) return Promise.resolve(null)
  const key = JSON.stringify(points)
  const hit = cache.get(key)
  if (hit) return hit
  const job = (async () => {
    try {
      const { Route } = await loadMapsLibrary<RouteLib>('routes')
      const { routes } = await Route.computeRoutes({
        origin: toLocation(points[0]),
        destination: toLocation(points[points.length - 1]),
        intermediates: points.slice(1, -1).map((p) => ({ location: toLocation(p) })),
        travelMode: 'DRIVING',
        fields: ['distanceMeters', 'durationMillis', 'legs', 'path'],
      })
      const r = routes?.[0]
      if (!r || r.distanceMeters === undefined || r.durationMillis === undefined) return null
      return {
        distanceMiles: Math.round((r.distanceMeters / METERS_PER_MILE) * 10) / 10,
        durationMinutes: Math.round(r.durationMillis / 60000),
        legs: (r.legs ?? []).map((l) => ({
          distanceMiles: Math.round(((l.distanceMeters ?? 0) / METERS_PER_MILE) * 10) / 10,
          durationMinutes: Math.round((l.durationMillis ?? 0) / 60000),
        })),
        draw: r.createPolylines ? (map: unknown) => r.createPolylines!().forEach((p) => p.setMap(map)) : undefined,
      }
    } catch {
      cache.delete(key)
      return null
    }
  })()
  cache.set(key, job)
  return job
}
