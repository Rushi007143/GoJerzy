import { CalendarDays, MapPin } from 'lucide-react'
import { Link } from 'react-router-dom'
import type { Experience } from '../../content/experiences'
import { experiencePhoto, useSiteSettings } from '../../hooks/SiteSettings'
import { formatPrice } from '../../lib/tours'
import { SmartImage } from '../ui/SmartImage'

export function ExperienceCard({ experience: e, headingLevel = 'h3' }: { experience: Experience; headingLevel?: 'h2' | 'h3' }) {
  const { destinations } = useSiteSettings()
  const H = headingLevel
  const stops = e.days.flatMap((d) => d.stops).filter((s) => s.destinationSlug)
  const places = [...new Set(stops.map((s) => destinations.find((d) => d.slug === s.destinationSlug)?.name).filter(Boolean))] as string[]
  return (
    <article className="group relative flex flex-col overflow-hidden rounded-[var(--radius-card)] bg-white shadow-card ring-1 ring-line">
      <div className="relative">
        <SmartImage
          photo={experiencePhoto(e, destinations)}
          label={e.name}
          aspect={3 / 2}
          sizes="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw"
          className="aspect-[3/2]"
          imgClassName="transition-transform duration-500 group-hover:scale-[1.03]"
        />
        <span className="road-sign absolute top-3 left-3">
          <CalendarDays className="h-3.5 w-3.5" aria-hidden="true" />
          {e.lengthLabel}
        </span>
      </div>
      <div className="flex flex-1 flex-col p-5 sm:p-6">
        <H className="text-xl">
          <Link to={`/experiences/${e.slug}`} className="after:absolute after:inset-0 hover:underline hover:decoration-2 hover:underline-offset-4">
            {e.name}
          </Link>
        </H>
        <p className="mt-2 text-ink-soft">{e.summary}</p>
        {places.length > 0 && (
          <p className="mt-3 flex items-start gap-1.5 text-sm text-ink-soft">
            <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-ink-faint" aria-hidden="true" />
            <span>{places.slice(0, 4).join(' · ')}</span>
          </p>
        )}
        <p className="mt-auto pt-4 text-sm font-extrabold text-navy-900">
          {e.startingPriceCents !== null ? `From ${formatPrice(e.startingPriceCents)}` : 'Request a custom quote'}
        </p>
      </div>
    </article>
  )
}
