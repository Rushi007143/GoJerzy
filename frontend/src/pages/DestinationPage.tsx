import { Clock, Lightbulb, MapPin, Route } from 'lucide-react'
import { useParams } from 'react-router-dom'
import { destinations as staticDestinations, regionLabels } from '../content/destinations'
import { ButtonLink } from '../components/ui/Button'
import { CtaPanel } from '../components/ui/CtaPanel'
import { DestinationCard, driveLabel, tourRequestLink } from '../components/ui/DestinationCard'
import { PageHero } from '../components/ui/PageHero'
import { Section } from '../components/ui/Section'
import { useSiteSettings } from '../hooks/SiteSettings'
import { usePageMeta } from '../hooks/usePageMeta'
import { formatPrice } from '../lib/tours'
import NotFoundPage from './NotFoundPage'

export default function DestinationPage() {
  const { slug = '' } = useParams()
  const { destinations } = useSiteSettings()
  const d = destinations.find((x) => x.slug === slug)
  const isBuiltIn = staticDestinations.some((x) => x.slug === slug)
  // Tours added in the admin have no prebuilt metadata, so describe them here.
  usePageMeta(
    !d
      ? { noindex: true }
      : isBuiltIn
        ? undefined
        : { title: `${d.name} Private Tour | gojerzy`, description: d.summary || `Private ${d.name} tour with gojerzy.`, noindex: false },
  )
  if (!d) return <NotFoundPage />
  const related = destinations.filter((x) => x.slug !== d.slug && x.region === d.region).slice(0, 3)
  const drive = driveLabel(d)

  return (
    <>
      <PageHero
        photo={d.photo}
        crumbs={[
          { label: 'Home', to: '/' },
          { label: 'Tours', to: '/tours' },
          { label: regionLabels[d.region], to: `/tours?region=${d.region}` },
          { label: d.name },
        ]}
        title={d.name}
        intro={d.summary}
      >
        <div className="flex flex-wrap items-center gap-3">
          <ButtonLink to={tourRequestLink(d)} size="lg">
            Request a tour
          </ButtonLink>
          {drive && <span className="road-sign text-sm">{drive}</span>}
        </div>
      </PageHero>

      <Section>
        <div className="grid gap-12 lg:grid-cols-[1.2fr_0.8fr] lg:gap-16">
          <div>
            <div className="prose-gj text-lg">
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
          </div>
          <aside>
            <div className="rounded-[var(--radius-card)] bg-pavement p-6 lg:sticky lg:top-28">
              <h2 className="text-xl">Trip at a glance</h2>
              <dl className="mt-4 divide-y divide-line">
                <div className="flex items-start justify-between gap-4 py-3">
                  <dt className="flex items-center gap-2 text-ink-soft">
                    <Clock className="h-4 w-4" aria-hidden="true" /> Suggested length
                  </dt>
                  <dd className="text-right font-bold text-navy-900">{d.suggestedDuration}</dd>
                </div>
                {d.driveFromJerseyCity && (
                  <div className="flex items-start justify-between gap-4 py-3">
                    <dt className="flex items-center gap-2 text-ink-soft">
                      <Route className="h-4 w-4" aria-hidden="true" /> Drive from Jersey City
                    </dt>
                    <dd className="text-right font-bold text-navy-900">{d.driveFromJerseyCity === 'local' ? 'Local' : d.driveFromJerseyCity}</dd>
                  </div>
                )}
                {d.startingPriceCents !== null && (
                  <div className="flex items-start justify-between gap-4 py-3">
                    <dt className="text-ink-soft">Starting from</dt>
                    <dd className="text-right font-bold text-navy-900">{formatPrice(d.startingPriceCents)}</dd>
                  </div>
                )}
              </dl>
              <p className="mt-3 text-sm text-ink-faint">
                {d.limitedAvailability ? 'Subject to availability. ' : ''}Drive times are estimates and depend on traffic. Your fare is confirmed when we
                approve your request.
              </p>
              <ButtonLink to={tourRequestLink(d)} className="mt-5 w-full">
                Request a {d.name} tour
              </ButtonLink>
            </div>
          </aside>
        </div>
      </Section>

      {related.length > 0 && (
        <Section tone="pavement" labelledBy="related-title">
          <h2 id="related-title" className="text-3xl">
            More in {regionLabels[d.region]}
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
        <CtaPanel title={`Plan your ${d.name} trip`} bookTo={tourRequestLink(d)} bookLabel="Request this tour" />
      </div>
    </>
  )
}
