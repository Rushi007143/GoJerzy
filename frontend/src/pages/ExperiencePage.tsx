import { CalendarDays, Info, SlidersHorizontal } from 'lucide-react'
import { useParams } from 'react-router-dom'
import { experiences as staticExperiences } from '../content/experiences'
import { ContactButtons } from '../components/layout/ContactLinks'
import { TripMap } from '../components/maps/TripMap'
import { DayTimeline } from '../components/travel/DayTimeline'
import { ExperienceCard } from '../components/travel/ExperienceCard'
import { ButtonLink } from '../components/ui/Button'
import { PageHero } from '../components/ui/PageHero'
import { Section } from '../components/ui/Section'
import { experiencePhoto, useSiteSettings } from '../hooks/SiteSettings'
import { usePageMeta } from '../hooks/usePageMeta'
import { buildWhatsAppEnquiry } from '../lib/whatsapp'
import { formatPrice } from '../lib/tours'
import NotFoundPage from './NotFoundPage'

export default function ExperiencePage() {
  const { slug = '' } = useParams()
  const { experiences, destinations } = useSiteSettings()
  const e = experiences.find((x) => x.slug === slug)
  const isBuiltIn = staticExperiences.some((x) => x.slug === slug)
  usePageMeta(!e ? { noindex: true } : isBuiltIn ? undefined : { title: `${e.name} — Private Trip | gojerzy`, description: e.summary, noindex: false })
  if (!e) return <NotFoundPage />

  const bySlug = new Map(destinations.map((d) => [d.slug, d]))
  const seen = new Set<string>()
  const points = e.days
    .flatMap((d) => d.stops)
    .map((s) => (s.destinationSlug ? bySlug.get(s.destinationSlug) : undefined))
    .filter((d) => d && d.lat !== null && d.lng !== null && !seen.has(d.slug) && seen.add(d.slug))
    .map((d) => ({ lat: d!.lat!, lng: d!.lng!, name: d!.name }))
  const photo = experiencePhoto(e, destinations)
  const bookTo = `/book?type=${e.bookingType}&experience=${e.slug}`
  const others = experiences.filter((x) => x.slug !== e.slug).slice(0, 3)

  return (
    <>
      <PageHero
        photo={photo ?? undefined}
        crumbs={[{ label: 'Home', to: '/' }, { label: 'Private travel & tours', to: '/tours' }, { label: e.name }]}
        title={e.name}
        intro={e.summary}
      >
        <div className="flex flex-wrap items-center gap-3">
          <ButtonLink to={bookTo} size="lg">
            Book this experience
          </ButtonLink>
          <ButtonLink
            to={`/plan-your-trip?experience=${e.slug}`}
            size="lg"
            variant="outline-light"
            icon={<SlidersHorizontal className="h-5 w-5" aria-hidden="true" />}
          >
            Customize it
          </ButtonLink>
          <span className="road-sign">
            <CalendarDays className="h-3.5 w-3.5" aria-hidden="true" /> {e.lengthLabel}
          </span>
        </div>
      </PageHero>

      <Section>
        <div className="grid gap-12 lg:grid-cols-[1.2fr_0.8fr] lg:gap-16">
          <div>
            <div className="prose-gj text-lg">
              {e.description.map((p) => (
                <p key={p.slice(0, 24)}>{p}</p>
              ))}
            </div>
            <h2 className="mt-12 text-2xl">Suggested itinerary</h2>
            <p className="mt-2 text-ink-soft">
              Suggested times are how long most people like to spend — not opening hours. Every stop is optional and we plan the order around traffic.
            </p>
            <div className="mt-6 space-y-5">
              {e.days.map((day, i) => (
                <DayTimeline key={`${day.title}-${i}`} day={day} index={i} total={e.days.length} />
              ))}
            </div>
          </div>
          <aside className="space-y-6">
            <div className="rounded-[var(--radius-card)] bg-pavement p-6 lg:sticky lg:top-28">
              <h2 className="text-xl">{e.startingPriceCents !== null ? `From ${formatPrice(e.startingPriceCents)}` : 'Request a Custom Quote'}</h2>
              <p className="mt-2 text-ink-soft">
                Private SUV and dedicated driver-host for your group. We confirm the plan, the price and exactly what’s included before anything is booked.
              </p>
              {e.goodToKnow.length > 0 && (
                <ul className="mt-4 space-y-2 text-sm text-ink-soft">
                  {e.goodToKnow.map((g) => (
                    <li key={g} className="flex gap-2">
                      <Info className="mt-0.5 h-4 w-4 shrink-0 text-sky-700" aria-hidden="true" /> {g}
                    </li>
                  ))}
                </ul>
              )}
              <div className="mt-5 flex flex-col gap-2">
                <ButtonLink to={bookTo}>Book this experience</ButtonLink>
                <ButtonLink to={`/plan-your-trip?experience=${e.slug}`} variant="outline">
                  Customize the stops
                </ButtonLink>
              </div>
              <ContactButtons className="mt-3 flex flex-wrap gap-2" size="sm" whatsappText={buildWhatsAppEnquiry(`the ${e.name} experience`)} />
            </div>
          </aside>
        </div>
        {points.length > 0 && (
          <div className="mt-12">
            <h2 className="text-2xl">On the map</h2>
            <TripMap className="mt-5" points={points} title={`Map of the ${e.name} stops`} />
          </div>
        )}
      </Section>

      {others.length > 0 && (
        <Section tone="pavement" labelledBy="more-exp">
          <h2 id="more-exp" className="text-3xl">
            More experiences
          </h2>
          <ul className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {others.map((x) => (
              <li key={x.slug} className="flex">
                <ExperienceCard experience={x} />
              </li>
            ))}
          </ul>
        </Section>
      )}
    </>
  )
}
