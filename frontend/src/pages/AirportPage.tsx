import { Clock, Info } from 'lucide-react'
import { RouteFacts } from '../components/maps/RouteFacts'
import { Link, useParams } from 'react-router-dom'
import { airports, getAirport } from '../content/airports'
import { faqs } from '../content/faqs'
import { photos } from '../content/images'
import { AccordionItem } from '../components/ui/Accordion'
import { ButtonLink } from '../components/ui/Button'
import { CtaPanel } from '../components/ui/CtaPanel'
import { PageHero } from '../components/ui/PageHero'
import { Section } from '../components/ui/Section'
import { useSiteSettings } from '../hooks/SiteSettings'
import { usePageMeta } from '../hooks/usePageMeta'
import NotFoundPage from './NotFoundPage'

export default function AirportPage() {
  const { slug = '' } = useParams()
  const airport = getAirport(slug)
  usePageMeta()
  const { policies } = useSiteSettings()
  if (!airport) return <NotFoundPage />
  const bookTo = `/book?type=airport_transfer&airport=${airport.code}&direction=dropoff`
  const airportFaqs = faqs.filter((f) => ['airport-pickup', 'flight-delay', 'luggage', 'request-confirmed'].includes(f.id))

  return (
    <>
      <PageHero
        photo={photos.airport}
        crumbs={[{ label: 'Home', to: '/' }, { label: 'Airport transfers', to: '/services/airport-transfers' }, { label: airport.shortName }]}
        title={`${airport.shortName} (${airport.code}) car service`}
        intro={`Private rides to and from ${airport.name} in ${airport.location}.`}
      >
        <div className="flex flex-wrap gap-3">
          <ButtonLink to={bookTo} size="lg">
            Book a ride to {airport.code}
          </ButtonLink>
          <ButtonLink to={`/book?type=airport_transfer&airport=${airport.code}&direction=pickup`} size="lg" variant="outline-light">
            Book a pickup from {airport.code}
          </ButtonLink>
        </div>
      </PageHero>

      <Section>
        <div className="grid gap-12 lg:grid-cols-[1.2fr_0.8fr] lg:gap-16">
          <div>
            <div className="prose-gj text-lg">
              {airport.intro.map((p) => (
                <p key={p.slice(0, 24)}>{p}</p>
              ))}
            </div>
            <h2 className="mt-12 text-2xl">Before you book</h2>
            <ul className="mt-5 space-y-3">
              {airport.notes.map((n) => (
                <li key={n} className="flex gap-3 text-ink-soft">
                  <Info className="mt-0.5 h-5 w-5 shrink-0 text-sky-700" aria-hidden="true" />
                  {n}
                </li>
              ))}
            </ul>
          </div>
          <aside>
            <div className="rounded-[var(--radius-card)] bg-pavement p-6">
              <h2 className="flex items-center gap-2 text-xl">
                <Clock className="h-5 w-5 text-sky-700" aria-hidden="true" />
                Distance and drive time
              </h2>
              <div className="mt-4">
                <RouteFacts to={{ lat: airport.lat, lng: airport.lng }} name={airport.shortName} />
              </div>
              <p className="mt-4 text-sm text-ink-faint">Traffic, weather and time of day make a big difference. We plan your pickup time with you.</p>
              <p className="mt-3 text-sm text-ink-soft">Arriving for a holiday? Ask for sightseeing on the way from the airport, when the schedule allows.</p>
            </div>
          </aside>
        </div>
      </Section>

      <Section tone="pavement" labelledBy="airport-faq">
        <div className="grid gap-10 lg:grid-cols-[0.8fr_1.2fr]">
          <h2 id="airport-faq" className="text-3xl">
            Airport pickup questions
          </h2>
          <div className="border-t border-line">
            {airportFaqs.map((f) => (
              <AccordionItem key={f.id} question={f.question}>
                <p>{f.answer(policies)}</p>
              </AccordionItem>
            ))}
          </div>
        </div>
      </Section>

      <Section labelledBy="other-airports">
        <h2 id="other-airports" className="text-2xl">
          Other airports
        </h2>
        <ul className="mt-5 flex flex-wrap gap-3">
          {airports
            .filter((a) => a.slug !== airport.slug)
            .map((a) => (
              <li key={a.slug}>
                <Link to={`/airports/${a.slug}`} className="road-sign px-3 py-2 text-sm">
                  <span className="text-sky-400">{a.code}</span> {a.shortName}
                </Link>
              </li>
            ))}
        </ul>
        <div className="mt-16">
          <CtaPanel title={`Flying from ${airport.code}?`} bookTo={bookTo} />
        </div>
      </Section>
    </>
  )
}
