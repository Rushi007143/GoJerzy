import { ExternalLink } from 'lucide-react'
import { useEffect, useMemo, useRef, useState } from 'react'
import { cn } from '../../lib/cn'
import { mapsDirectionsUrl, type LatLng } from '../../lib/geo'
import { loadMapsLibrary, placesEnabled } from '../../lib/googlePlaces'
import { computeDrivingRoute } from '../../lib/googleRoutes'

export interface MapPoint extends LatLng {
  name: string
}

interface MapsLib {
  Map: new (
    el: HTMLElement,
    opts: Record<string, unknown>,
  ) => { fitBounds(b: unknown, pad?: number): void; setCenter(c: LatLng): void; setZoom(z: number): void }
  LatLngBounds: new () => { extend(p: LatLng): void }
}
interface MarkerLib {
  Marker: new (opts: Record<string, unknown>) => unknown
}

/**
 * Map of a trip. With a Google Maps key it shows an interactive map with the
 * driving route; without one, a simple schematic of the stops (not to scale
 * for roads) plus a link that opens the route in Google Maps.
 */
export function TripMap({ points, className, title = 'Map of your trip' }: { points: MapPoint[]; className?: string; title?: string }) {
  const [googleFailed, setGoogleFailed] = useState(false)
  const useGoogle = placesEnabled && !googleFailed && points.length > 0
  const link = points.length ? mapsDirectionsUrl(points.length === 1 ? [points[0]] : points) : null
  return (
    <figure className={cn('overflow-hidden rounded-[var(--radius-card)] bg-white ring-1 ring-line', className)}>
      {useGoogle ? <GoogleTripMap points={points} title={title} onFail={() => setGoogleFailed(true)} /> : <SchematicMap points={points} title={title} />}
      <figcaption className="flex flex-wrap items-center justify-between gap-2 border-t border-line px-4 py-2.5 text-xs text-ink-soft">
        <span>{useGoogle ? 'Driving route from Google Maps. Traffic changes times on the day.' : 'Stops shown by location — not a driving route.'}</span>
        {link && points.length > 1 && (
          <a href={link} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 font-bold text-sky-700 hover:underline">
            Open in Google Maps <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
            <span className="sr-only">(opens in a new tab)</span>
          </a>
        )}
      </figcaption>
    </figure>
  )
}

function GoogleTripMap({ points, title, onFail }: { points: MapPoint[]; title: string; onFail: () => void }) {
  const ref = useRef<HTMLDivElement>(null)
  const key = JSON.stringify(points.map((p) => [p.lat, p.lng]))
  useEffect(() => {
    let cancelled = false
    ;(async () => {
      try {
        const [{ Map, LatLngBounds }, { Marker }] = await Promise.all([loadMapsLibrary<MapsLib>('maps'), loadMapsLibrary<MarkerLib>('marker')])
        if (cancelled || !ref.current) return
        const map = new Map(ref.current, { center: points[0], zoom: 11, mapTypeControl: false, streetViewControl: false, fullscreenControl: false })
        const bounds = new LatLngBounds()
        points.forEach((p, i) => {
          bounds.extend(p)
          new Marker({ map, position: { lat: p.lat, lng: p.lng }, title: p.name, label: { text: String(i + 1), color: '#081830', fontWeight: '800' } })
        })
        if (points.length > 1) map.fitBounds(bounds, 48)
        else map.setZoom(13)
        if (points.length > 1) {
          const route = await computeDrivingRoute(points)
          if (!cancelled) route?.draw?.(map)
        }
      } catch {
        if (!cancelled) onFail()
      }
    })()
    return () => {
      cancelled = true
    }
  }, [key])
  return <div ref={ref} role="region" aria-label={title} className="h-72 w-full bg-pavement sm:h-80" />
}

/** Equirectangular projection of the stops into a fixed box. */
function SchematicMap({ points, title }: { points: MapPoint[]; title: string }) {
  // A compact viewBox keeps labels readable when the map is scaled down on phones.
  const W = 480
  const H = 300
  const PAD = 40
  const layout = useMemo(() => {
    if (!points.length) return []
    const lats = points.map((p) => p.lat)
    const lngs = points.map((p) => p.lng)
    const midLat = (Math.min(...lats) + Math.max(...lats)) / 2
    const kx = Math.cos((midLat * Math.PI) / 180)
    const xs = lngs.map((l) => l * kx)
    const [minX, maxX, minY, maxY] = [Math.min(...xs), Math.max(...xs), Math.min(...lats), Math.max(...lats)]
    const span = Math.max(maxX - minX, maxY - minY, 0.02)
    const scale = Math.min((W - PAD * 2) / span, (H - PAD * 2) / span)
    const ox = (W - (maxX - minX) * scale) / 2
    const oy = (H - (maxY - minY) * scale) / 2
    return points.map((p, i) => ({ ...p, x: ox + (xs[i] - minX) * scale, y: H - (oy + (p.lat - minY) * scale) }))
  }, [points])

  if (!points.length) {
    return <div className="flex h-72 items-center justify-center bg-pavement text-sm text-ink-soft sm:h-80">Add stops to see them on the map.</div>
  }
  return (
    <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`${title}: ${points.map((p) => p.name).join(', ')}`} className="h-72 w-full bg-sky-50 sm:h-80">
      <defs>
        <pattern id="trip-grid" width="32" height="32" patternUnits="userSpaceOnUse">
          <path d="M32 0H0V32" fill="none" stroke="#c4e3f7" strokeWidth="1" />
        </pattern>
      </defs>
      <rect width={W} height={H} fill="url(#trip-grid)" />
      {layout.length > 1 && (
        <polyline
          points={layout.map((p) => `${p.x},${p.y}`).join(' ')}
          fill="none"
          stroke="#0e2240"
          strokeWidth="3"
          strokeDasharray="2 9"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      )}
      {layout.map((p, i) => (
        <g key={`${p.name}-${i}`} transform={`translate(${p.x} ${p.y})`}>
          <circle r="12" fill={i === 0 ? '#0e2240' : '#f2711c'} stroke="#fff" strokeWidth="3" />
          <text textAnchor="middle" dy="4.5" fontSize="12" fontWeight="800" fill={i === 0 ? '#fff' : '#081830'}>
            {i + 1}
          </text>
          <text
            x={p.x > W - 180 ? -18 : 18}
            textAnchor={p.x > W - 180 ? 'end' : 'start'}
            dy="4.5"
            fontSize="13"
            fontWeight="700"
            fill="#0e2240"
            paintOrder="stroke"
            stroke="#f1f8fd"
            strokeWidth="4"
          >
            {p.name.length > 26 ? `${p.name.slice(0, 25)}…` : p.name}
          </text>
        </g>
      ))}
    </svg>
  )
}
