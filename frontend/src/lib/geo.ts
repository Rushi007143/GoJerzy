export interface LatLng {
  lat: number
  lng: number
}

const toRad = (d: number) => (d * Math.PI) / 180

/** Straight-line ("as the crow flies") distance in miles. Not a driving distance. */
export function haversineMiles(a: LatLng, b: LatLng): number {
  const R = 3958.8
  const dLat = toRad(b.lat - a.lat)
  const dLng = toRad(b.lng - a.lng)
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * Math.sin(dLng / 2) ** 2
  return 2 * R * Math.asin(Math.sqrt(h))
}

export function formatMiles(miles: number): string {
  if (miles < 10) return `${miles.toFixed(1)} mi`
  return `${Math.round(miles).toLocaleString('en-US')} mi`
}

export function formatMinutes(minutes: number): string {
  const m = Math.round(minutes)
  if (m < 60) return `${m} min`
  const h = Math.floor(m / 60)
  const rest = m % 60
  return rest ? `${h} h ${rest} min` : `${h} h`
}

/**
 * Rough planning figure used only when Google Maps isn't configured: road
 * distance ≈ 1.3 × straight line at an average 35 mph, rounded to 5 minutes.
 * Always labelled as a rough estimate in the interface.
 */
export function roughDriveMinutes(a: LatLng, b: LatLng): number {
  const miles = haversineMiles(a, b) * 1.3
  return Math.max(5, Math.round(((miles / 35) * 60) / 5) * 5)
}

/** Google Maps link for one place (no API key needed). */
export function mapsSearchUrl(query: string, point?: LatLng | null): string {
  const q = point ? `${point.lat},${point.lng}` : query
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(q)}`
}

/** Google Maps directions link through several stops (no API key needed). */
export function mapsDirectionsUrl(points: (string | LatLng)[]): string {
  const fmt = (p: string | LatLng) => (typeof p === 'string' ? p : `${p.lat},${p.lng}`)
  const list = points.map(fmt).filter(Boolean)
  if (list.length < 2) return mapsSearchUrl(list[0] ?? '')
  const params = new URLSearchParams({ api: '1', origin: list[0], destination: list[list.length - 1], travelmode: 'driving' })
  const mid = list.slice(1, -1).slice(0, 9)
  if (mid.length) params.set('waypoints', mid.join('|'))
  return `https://www.google.com/maps/dir/?${params.toString()}`
}
