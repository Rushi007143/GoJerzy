import { Clock, MapPin, Route } from 'lucide-react'
import { Link } from 'react-router-dom'
import type { Destination } from '../../content/destinations'
import { regionLabels } from '../../content/destinations'
import { interestShort } from '../../content/interests'
import { useSiteSettings } from '../../hooks/SiteSettings'
import { formatMiles, haversineMiles } from '../../lib/geo'
import { formatPrice } from '../../lib/tours'
import { ButtonLink } from './Button'
import { SmartImage } from './SmartImage'

/** Straight-line distance from the configured starting point, e.g. "12 mi from Jersey City, NJ". */
export function useDistanceLabel(d: Pick<Destination, 'lat' | 'lng'>): string {
  const { serviceArea } = useSiteSettings()
  if (d.lat === null || d.lng === null) return ''
  const miles = haversineMiles(serviceArea.startingPoint, { lat: d.lat, lng: d.lng })
  if (miles < 1.5) return `In ${serviceArea.startingPoint.name}`
  return `${formatMiles(miles)} from ${serviceArea.startingPoint.name.split(',')[0]}`
}

export const tourRequestLink = (d: Pick<Destination, 'slug' | 'bookingType'>) => `/book?type=${d.bookingType}&tour=${encodeURIComponent(d.slug)}`

/** Destination card for the directory and the tours hub. */
export function DestinationCard({ destination: d, headingLevel = 'h3' }: { destination: Destination; headingLevel?: 'h2' | 'h3' }) {
  const H = headingLevel
  const distance = useDistanceLabel(d)
  return (
    <article className="group flex flex-col overflow-hidden rounded-[var(--radius-card)] bg-white shadow-card ring-1 ring-line">
      <Link to={`/tours/${d.slug}`} tabIndex={-1} aria-hidden="true" className="relative block">
        <SmartImage
          photo={d.photo}
          label={d.name}
          aspect={4 / 3}
          sizes="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw"
          className="aspect-[4/3]"
          imgClassName="transition-transform duration-500 group-hover:scale-[1.03]"
        />
        {distance && (
          <span className="road-sign absolute bottom-3 left-3" title="Straight-line distance, not driving distance">
            {distance}
          </span>
        )}
      </Link>
      <div className="flex flex-1 flex-col p-5 sm:p-6">
        <p className="flex items-center gap-1.5 text-sm font-bold text-sky-700">
          <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
          {d.location || regionLabels[d.region]}
        </p>
        <H className="mt-1 text-xl">
          <Link to={`/tours/${d.slug}`} className="hover:underline hover:decoration-2 hover:underline-offset-4">
            {d.name}
          </Link>
        </H>
        <p className="mt-2 text-ink-soft">{d.summary}</p>
        {d.categories.length > 0 && (
          <ul className="mt-3 flex flex-wrap gap-1.5" aria-label="Good for">
            {d.categories.slice(0, 3).map((c) => (
              <li key={c} className="rounded-full bg-sky-50 px-2.5 py-0.5 text-xs font-bold text-sky-700">
                {interestShort(c)}
              </li>
            ))}
          </ul>
        )}
        <dl className="mt-4 flex flex-wrap gap-x-5 gap-y-1.5 text-sm text-ink-soft">
          <div className="flex items-center gap-1.5">
            <dt>
              <Clock className="h-4 w-4 text-ink-faint" aria-hidden="true" />
              <span className="sr-only">Suggested length</span>
            </dt>
            <dd>{d.suggestedDuration}</dd>
          </div>
          {d.limitedAvailability && (
            <div className="flex items-center gap-1.5">
              <dt>
                <Route className="h-4 w-4 text-ink-faint" aria-hidden="true" />
                <span className="sr-only">Availability</span>
              </dt>
              <dd>Long drive — planned with rest stops</dd>
            </div>
          )}
        </dl>
        {d.startingPriceCents !== null && <p className="mt-3 font-extrabold text-navy-900">From {formatPrice(d.startingPriceCents)}</p>}
        <div className="mt-auto flex flex-wrap gap-2 pt-5">
          <ButtonLink to={`/tours/${d.slug}`} variant="outline" size="sm">
            Explore
          </ButtonLink>
          <ButtonLink to={`/plan-your-trip?add=${encodeURIComponent(d.slug)}`} variant="ghost" size="sm">
            Add to my trip
          </ButtonLink>
        </div>
      </div>
    </article>
  )
}
