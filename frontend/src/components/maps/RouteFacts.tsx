import { Car, Ruler } from 'lucide-react'
import { useEffect, useState } from 'react'
import { useSiteSettings } from '../../hooks/SiteSettings'
import { formatMiles, formatMinutes, haversineMiles, type LatLng } from '../../lib/geo'
import { computeDrivingRoute, routesEnabled, type RouteResult } from '../../lib/googleRoutes'

/**
 * Distance from the configured starting point. Shows Google Maps driving
 * distance and time when configured; otherwise straight-line distance only —
 * we never print made-up drive times.
 */
export function RouteFacts({ to, name }: { to: LatLng; name: string }) {
  const { serviceArea } = useSiteSettings()
  const from = serviceArea.startingPoint
  const [route, setRoute] = useState<RouteResult | null>(null)
  useEffect(() => {
    let live = true
    computeDrivingRoute([
      { lat: from.lat, lng: from.lng },
      { lat: to.lat, lng: to.lng },
    ]).then((r) => live && setRoute(r))
    return () => {
      live = false
    }
  }, [from.lat, from.lng, to.lat, to.lng])
  const straight = haversineMiles(from, to)
  return (
    <dl className="grid gap-3 sm:grid-cols-2">
      {route ? (
        <div className="flex items-start gap-3">
          <Car className="mt-0.5 h-5 w-5 shrink-0 text-sky-700" aria-hidden="true" />
          <div>
            <dt className="text-sm text-ink-soft">Driving from {from.name}</dt>
            <dd className="font-bold">
              {formatMiles(route.distanceMiles)} · about {formatMinutes(route.durationMinutes)}
            </dd>
            <dd className="text-xs text-ink-faint">Google Maps estimate right now; traffic changes it.</dd>
          </div>
        </div>
      ) : null}
      <div className="flex items-start gap-3">
        <Ruler className="mt-0.5 h-5 w-5 shrink-0 text-sky-700" aria-hidden="true" />
        <div>
          <dt className="text-sm text-ink-soft">Distance from {from.name}</dt>
          <dd className="font-bold">{straight < 1.5 ? `${name} is right here` : `${formatMiles(straight)} in a straight line`}</dd>
          {!route && (
            <dd className="text-xs text-ink-faint">
              {routesEnabled ? 'Driving time loads from Google Maps.' : 'We confirm driving time when we plan your trip.'}
            </dd>
          )}
        </div>
      </div>
    </dl>
  )
}
