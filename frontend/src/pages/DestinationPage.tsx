import { CalendarHeart, Clock, ExternalLink, Lightbulb, MapPin, Sparkles, Sun, Tag } from 'lucide-react'
import { Link, useParams } from 'react-router-dom'
import { destinations as staticDestinations, regionLabels } from '../content/destinations'
import { interestLabel } from '../content/interests'
import { RouteFacts } from '../components/maps/RouteFacts'
import { TripMap } from '../components/maps/TripMap'
import { ExperienceCard } from '../components/travel/ExperienceCard'
import { ButtonAnchor, ButtonLink } from '../components/ui/Button'
import { CtaPanel } from '../components/ui/CtaPanel'
import { DestinationCard, tourRequestLink } from '../components/ui/DestinationCard'
import { PageHero } from '../components/ui/PageHero'
import { Section } from '../components/ui/Section'
import { useSiteSettings } from '../hooks/SiteSettings'
import { usePageMeta } from '../hooks/usePageMeta'
import { mapsSearchUrl } from '../lib/geo'
import { formatPrice } from '../lib/tours'
import NotFoundPage from './NotFoundPage'

export default function DestinationPage() {
  const { slug = '' } = useParams()
  const { destinations, experiences } = useSiteSettings()
  const d = destinations.find((x) => x.slug === slug)
  const isBuiltIn = staticDestinations.some((x) => x.slug === slug)
  // Destinations added in the admin have no prebuilt metadata, so describe them here.
  usePageMeta(
    !d
      ? { noindex: true }
      : isBuiltIn
        ? undefined
        : { title: `${d.name} Private Trip from New Jersey | gojerzy`, description: d.summary || `Private ${d.name} trip with gojerzy.`, noindex: false },
  )
  if (!d) return <NotFoundPage />
  const bySlug = new Map(destinations.map((x) => [x.slug, x]))
  const nearby = d.nearby.map((s) => bySlug.get(s)).filter((x) => x !== undefined)
  const combos = d.combos.map((s) => bySlug.get(s)).filter((x) => x !== undefined)
  const related = (nearby.length ? nearby : destinations.filter((x) => x.slug !== d.slug && x.region === d.region)).slice(0, 3)
  const inExperiences = experiences.filter((e) => e.days.some((day) => day.stops.some((s) => s.destinationSlug === d.slug))).slice(0, 3)
  const point = d.lat !== null && d.lng !== null ? { lat: d.lat, lng: d.lng } : null
  const mapsUrl = mapsSearchUrl(`${d.name}, ${d.location}`)

  return (
    <>
      <PageHero
        photo={d.photo ?? undefined}
        crumbs={[
          { label: 'Home', to: '/' },
          { label: 'Destinations', to: '/destinations' },
          { label: regionLabels[d.region], to: `/destinations?region=${d.region}` },
          { label: d.name },
        ]}
        title={d.name}
        intro={d.summary}
      >
        <div className="flex flex-wrap items-center gap-3">
          <ButtonLink to={tourRequestLink(d)} size="lg">
            Book a private trip
          </ButtonLink>
          <ButtonLink to={`/plan-your-trip?add=${d.slug}`} size="lg" variant="outline-light">
            Add to my trip
          </ButtonLink>
        </div>
      </PageHero>

      <Section>
        <div className="grid gap-12 lg:grid-cols-[1.2fr_0.8fr] lg:gap-16">
          <div>
            {d.whyVisit && (
              <p className="flex gap-3 text-xl font-bold text-navy-900">
                <Sparkles className="mt-1 h-5 w-5 shrink-0 text-sunset-600" aria-hidden="true" />
                {d.whyVisit}
              </p>
            )}
            <div className="prose-gj mt-6 text-lg">
              {d.description.map((p) => (
                <p key={p.slice(0, 24)}>{p}</p>
              ))}
            </div>
            {d.highlights.length > 0 && (
              <>
                <h2 className="mt-12 text-2xl">Highlights</h2>
                <ul className="mt-5 grid gap-3 sm:grid-cols-2">
                  {d.highlights.map((h) => (
                    <li key={h} className="flex gap-3">
                      <MapPin className="mt-0.5 h-5 w-5 shrink-0 text-sunset-600" aria-hidden="true" />
                      <span className="font-semibold text-navy-900">{h}</span>
                    </li>
                  ))}
                </ul>
              </>
            )}
            {d.activities.length > 0 && (
              <>
                <h2 className="mt-12 text-2xl">Things to do</h2>
                <ul className="mt-5 flex flex-wrap gap-2">
                  {d.activities.map((a) => (
                    <li key={a} className="rounded-full bg-sky-50 px-3.5 py-1.5 font-bold text-navy-900">
                      {a}
                    </li>
                  ))}
                </ul>
              </>
            )}
            {d.tips.length > 0 && (
              <>
                <h2 className="mt-12 text-2xl">Planning tips</h2>
                <ul className="mt-5 space-y-3">
                  {d.tips.map((t) => (
                    <li key={t} className="flex gap-3 text-ink-soft">
                      <Lightbulb className="mt-0.5 h-5 w-5 shrink-0 text-sky-700" aria-hidden="true" />
                      {t}
                    </li>
                  ))}
                </ul>
              </>
            )}
            {combos.length > 0 && (
              <>
                <h2 className="mt-12 text-2xl">Pairs well with</h2>
                <p className="mt-2 text-ink-soft">Suggested combinations for one trip:</p>
                <ul className="mt-4 flex flex-wrap gap-2">
                  {combos.map((c) => (
                    <li key={c.slug}>
                      <Link to={`/tours/${c.slug}`} className="road-sign hover:-translate-y-0.5">
                        {d.name} + {c.name}
                      </Link>
                    </li>
                  ))}
                </ul>
              </>
            )}
            {point && (
              <>
                <h2 className="mt-12 text-2xl">Where it is</h2>
                <div className="mt-5 space-y-5">
                  <RouteFacts to={point} name={d.name} />
                  <TripMap points={[{ ...point, name: d.name }]} title={`Map showing ${d.name}`} />
                </div>
              </>
            )}
          </div>
          <aside>
            <div className="rounded-[var(--radius-card)] bg-pavement p-6 lg:sticky lg:top-28">
              <h2 className="text-xl">At a glance</h2>
              <dl className="mt-4 divide-y divide-line">
                {d.location && (
                  <div className="flex items-start justify-between gap-4 py-3">
                    <dt className="flex items-center gap-2 text-ink-soft">
                      <MapPin className="h-4 w-4" aria-hidden="true" /> Location
                    </dt>
                    <dd className="text-right font-bold text-navy-900">{d.location}</dd>
                  </div>
                )}
                {d.categories.length > 0 && (
                  <div className="flex items-start justify-between gap-4 py-3">
                    <dt className="flex items-center gap-2 text-ink-soft">
                      <Tag className="h-4 w-4" aria-hidden="true" /> Good for
                    </dt>
                    <dd className="text-right font-bold text-navy-900">{d.categories.map(interestLabel).join(', ')}</dd>
                  </div>
                )}
                <div className="flex items-start justify-between gap-4 py-3">
                  <dt className="flex items-center gap-2 text-ink-soft">
                    <Clock className="h-4 w-4" aria-hidden="true" /> Suggested length
                  </dt>
                  <dd className="text-right font-bold text-navy-900">{d.suggestedDuration}</dd>
                </div>
                {d.bestSeason && (
                  <div className="flex items-start justify-between gap-4 py-3">
                    <dt className="flex items-center gap-2 text-ink-soft">
                      <Sun className="h-4 w-4" aria-hidden="true" /> Best time to go
                    </dt>
                    <dd className="text-right font-bold text-navy-900">{d.bestSeason}</dd>
                  </div>
                )}
                {d.startingPriceCents !== null && (
                  <div className="flex items-start justify-between gap-4 py-3">
                    <dt className="text-ink-soft">Starting from</dt>
                    <dd className="text-right font-bold text-navy-900">{formatPrice(d.startingPriceCents)}</dd>
                  </div>
                )}
              </dl>
              <div className="mt-4 flex flex-col gap-2">
                {d.officialUrl && (
                  <ButtonAnchor
                    href={d.officialUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    variant="outline"
                    size="sm"
                    icon={<ExternalLink className="h-4 w-4" aria-hidden="true" />}
                  >
                    Official website{d.officialLabel ? ` · ${d.officialLabel}` : ''}
                    <span className="sr-only"> (opens in a new tab)</span>
                  </ButtonAnchor>
                )}
                <ButtonAnchor
                  href={mapsUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  variant="ghost"
                  size="sm"
                  icon={<MapPin className="h-4 w-4" aria-hidden="true" />}
                >
                  Open in Google Maps<span className="sr-only"> (opens in a new tab)</span>
                </ButtonAnchor>
              </div>
              <p className="mt-3 text-sm text-ink-faint">
                {d.limitedAvailability ? 'A long drive — we plan it with rest stops, subject to availability. ' : ''}Check opening hours and tickets on the
                official website. Your price is confirmed when we approve your request.
              </p>
              <ButtonLink to={tourRequestLink(d)} className="mt-5 w-full">
                <CalendarHeart className="h-5 w-5" aria-hidden="true" /> Book a {d.name} trip
              </ButtonLink>
            </div>
          </aside>
        </div>
      </Section>

      {inExperiences.length > 0 && (
        <Section tone="pavement" labelledBy="exp-title">
          <h2 id="exp-title" className="text-3xl">
            Experiences that include {d.name}
          </h2>
          <ul className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {inExperiences.map((e) => (
              <li key={e.slug} className="flex">
                <ExperienceCard experience={e} />
              </li>
            ))}
          </ul>
        </Section>
      )}

      {related.length > 0 && (
        <Section labelledBy="related-title">
          <h2 id="related-title" className="text-3xl">
            {nearby.length ? 'Nearby' : `More in ${regionLabels[d.region]}`}
          </h2>
          <ul className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {related.map((r) => (
              <li key={r.slug} className="flex">
                <DestinationCard destination={r} />
              </li>
            ))}
          </ul>
        </Section>
      )}

      <div className="container-page py-16 sm:py-24">
        <CtaPanel title={`Plan your ${d.name} trip`} bookTo={tourRequestLink(d)} bookLabel="Book a private trip" />
      </div>
    </>
  )
}
