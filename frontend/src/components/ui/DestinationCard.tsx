import { Clock, Route } from 'lucide-react'
import { Link } from 'react-router-dom'
import type { Destination } from '../../content/destinations'
import { regionLabels } from '../../content/destinations'
import { formatPrice } from '../../lib/tours'
import { ButtonLink } from './Button'
import { SmartImage } from './SmartImage'

export const driveLabel = (d: Destination) =>
  !d.driveFromJerseyCity ? '' : d.driveFromJerseyCity === 'local' ? 'In Jersey City' : `${d.driveFromJerseyCity.replace(/^about /, '')} from Jersey City`

export const tourRequestLink = (d: Destination) => `/book?service=private_tour&tour=${encodeURIComponent(d.slug)}&dropoff=${encodeURIComponent(d.name)}`

/** Full destination card for the Tours page. */
export function DestinationCard({ destination: d, headingLevel = 'h3' }: { destination: Destination; headingLevel?: 'h2' | 'h3' }) {
  const H = headingLevel
  const drive = driveLabel(d)
  return (
    <article className="group flex flex-col overflow-hidden rounded-[var(--radius-card)] bg-white shadow-card ring-1 ring-line">
      <Link to={`/tours/${d.slug}`} tabIndex={-1} aria-hidden="true" className="relative block">
        <SmartImage
          photo={d.photo}
          aspect={4 / 3}
          sizes="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw"
          className="aspect-[4/3]"
          imgClassName="transition-transform duration-500 group-hover:scale-[1.03]"
        />
        {drive && <span className="road-sign absolute bottom-3 left-3">{drive}</span>}
      </Link>
      <div className="flex flex-1 flex-col p-5 sm:p-6">
        <p className="text-sm font-bold text-sky-700">{regionLabels[d.region]}</p>
        <H className="mt-1 text-xl">
          <Link to={`/tours/${d.slug}`} className="hover:underline hover:decoration-2 hover:underline-offset-4">
            {d.name}
          </Link>
        </H>
        <p className="mt-2 text-ink-soft">{d.summary}</p>
        <dl className="mt-4 flex flex-wrap gap-x-5 gap-y-1.5 text-sm text-ink-soft">
          <div className="flex items-center gap-1.5">
            <dt>
              <Clock className="h-4 w-4 text-ink-faint" aria-hidden="true" />
              <span className="sr-only">Suggested duration</span>
            </dt>
            <dd>{d.suggestedDuration}</dd>
          </div>
          {d.limitedAvailability && (
            <div className="flex items-center gap-1.5">
              <dt>
                <Route className="h-4 w-4 text-ink-faint" aria-hidden="true" />
                <span className="sr-only">Availability</span>
              </dt>
              <dd>Subject to availability</dd>
            </div>
          )}
        </dl>
        {d.startingPriceCents !== null && <p className="mt-3 font-extrabold text-navy-900">From {formatPrice(d.startingPriceCents)}</p>}
        <div className="mt-auto flex flex-wrap gap-2 pt-5">
          <ButtonLink to={`/tours/${d.slug}`} variant="outline" size="sm">
            Explore destination
          </ButtonLink>
          <ButtonLink to={tourRequestLink(d)} size="sm">
            Request a tour
          </ButtonLink>
        </div>
      </div>
    </article>
  )
}
