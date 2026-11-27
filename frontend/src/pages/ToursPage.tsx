import { useSearchParams } from 'react-router-dom'
import { regionLabels, type Region } from '../content/destinations'
import { photos } from '../content/images'
import { ButtonLink } from '../components/ui/Button'
import { DestinationCard } from '../components/ui/DestinationCard'
import { PageHero } from '../components/ui/PageHero'
import { Section } from '../components/ui/Section'
import { useSiteSettings } from '../hooks/SiteSettings'
import { usePageMeta } from '../hooks/usePageMeta'
import { cn } from '../lib/cn'

const filters: { id: Region | 'all'; label: string }[] = [
  { id: 'all', label: 'All destinations' },
  { id: 'new-york', label: regionLabels['new-york'] },
  { id: 'new-jersey', label: regionLabels['new-jersey'] },
  { id: 'long-distance', label: regionLabels['long-distance'] },
]

export default function ToursPage() {
  usePageMeta()
  const { destinations } = useSiteSettings()
  const [params, setParams] = useSearchParams()
  const active = (filters.find((f) => f.id === params.get('region'))?.id ?? 'all') as Region | 'all'
  const shown = active === 'all' ? destinations : destinations.filter((d) => d.region === active)

  return (
    <>
      <PageHero
        photo={photos.statueOfLiberty}
        crumbs={[{ label: 'Home', to: '/' }, { label: 'Tours' }]}
        title="Private tours & destinations"
        intro="Explore New York City and New Jersey — or go further to Philadelphia, Washington, DC and Niagara Falls — with your own vehicle and driver."
      >
        <ButtonLink to="/book?service=private_tour" size="lg">
          Request a custom tour
        </ButtonLink>
      </PageHero>

      <Section>
        <div role="group" aria-label="Filter destinations by region" className="-mx-5 mb-10 flex gap-2 overflow-x-auto px-5 pb-1 sm:mx-0 sm:flex-wrap sm:px-0">
          {filters.map((f) => (
            <button
              key={f.id}
              type="button"
              aria-pressed={active === f.id}
              onClick={() => setParams(f.id === 'all' ? {} : { region: f.id }, { replace: true, preventScrollReset: true })}
              className={cn(
                'h-11 shrink-0 rounded-full px-5 text-sm font-extrabold transition-colors',
                active === f.id ? 'bg-navy-900 text-white' : 'bg-pavement text-navy-900 hover:bg-sky-100',
              )}
            >
              {f.label}
            </button>
          ))}
        </div>
        <p className="sr-only" aria-live="polite">
          Showing {shown.length} destinations
        </p>
        <ul className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {shown.map((d) => (
            <li key={d.slug} className="flex">
              <DestinationCard destination={d} headingLevel="h2" />
            </li>
          ))}
          <li className="flex">
            <article className="flex w-full flex-col justify-between rounded-[var(--radius-card)] bg-navy-900 p-6 text-white sm:p-8">
              <div>
                <h2 className="text-2xl text-white">Somewhere else in mind?</h2>
                <p className="mt-3 text-sky-100/85">
                  Outlet shopping, a family visit, a wedding venue, a stadium or a string of stops — tell us your plan and we’ll put together a private tour
                  around it.
                </p>
              </div>
              <div className="pt-6">
                <ButtonLink to="/book?service=private_tour">Request a custom tour</ButtonLink>
              </div>
            </article>
          </li>
        </ul>
      </Section>
    </>
  )
}
