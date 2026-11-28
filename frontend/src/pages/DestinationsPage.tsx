import { Search } from 'lucide-react'
import { useSearchParams } from 'react-router-dom'
import { regionLabels, regionOrder, type Region } from '../content/destinations'
import { photos } from '../content/images'
import { interests } from '../content/interests'
import { ButtonLink } from '../components/ui/Button'
import { DestinationCard } from '../components/ui/DestinationCard'
import { PageHero } from '../components/ui/PageHero'
import { Section } from '../components/ui/Section'
import { useSiteSettings } from '../hooks/SiteSettings'
import { usePageMeta } from '../hooks/usePageMeta'
import type { Interest } from '../lib/booking'
import { cn } from '../lib/cn'

export default function DestinationsPage() {
  usePageMeta()
  const { destinations } = useSiteSettings()
  const [params, setParams] = useSearchParams()
  const region = (regionOrder.find((r) => r === params.get('region')) ?? 'all') as Region | 'all'
  const category = (interests.find((i) => i.id === params.get('type'))?.id ?? '') as Interest | ''
  const q = params.get('q') ?? ''
  const set = (key: string, value: string) => {
    const next = new URLSearchParams(params)
    if (value) next.set(key, value)
    else next.delete(key)
    setParams(next, { replace: true, preventScrollReset: true })
  }
  const needle = q.trim().toLowerCase()
  const shown = destinations.filter(
    (d) =>
      (region === 'all' || d.region === region) &&
      (!category || d.categories.includes(category)) &&
      (!needle || [d.name, d.location, d.summary, ...d.activities].join(' ').toLowerCase().includes(needle)),
  )
  const chip = (on: boolean) =>
    cn('h-10 shrink-0 rounded-full px-4 text-sm font-extrabold transition-colors', on ? 'bg-navy-900 text-white' : 'bg-pavement text-navy-900 hover:bg-sky-100')

  return (
    <>
      <PageHero
        photo={photos.statueOfLiberty}
        crumbs={[{ label: 'Home', to: '/' }, { label: 'Destinations' }]}
        title="Destination guide"
        intro="Where to go from New Jersey — city sights, coast, mountains and historic towns — with why each place is worth it, when to go and what pairs well."
      >
        <ButtonLink to="/plan-your-trip" size="lg">
          Plan Your Journey
        </ButtonLink>
      </PageHero>

      <Section>
        <div className="mb-8 grid gap-4 lg:grid-cols-[1fr_18rem] lg:items-end">
          <div className="space-y-3">
            <div role="group" aria-label="Filter by region" className="-mx-5 flex gap-2 overflow-x-auto px-5 pb-1 sm:mx-0 sm:flex-wrap sm:px-0">
              <button type="button" aria-pressed={region === 'all'} onClick={() => set('region', '')} className={chip(region === 'all')}>
                Everywhere
              </button>
              {regionOrder.map((r) => (
                <button key={r} type="button" aria-pressed={region === r} onClick={() => set('region', r)} className={chip(region === r)}>
                  {regionLabels[r]}
                </button>
              ))}
            </div>
            <div role="group" aria-label="Filter by type of trip" className="-mx-5 flex gap-2 overflow-x-auto px-5 pb-1 sm:mx-0 sm:flex-wrap sm:px-0">
              {interests.map((i) => (
                <button
                  key={i.id}
                  type="button"
                  aria-pressed={category === i.id}
                  onClick={() => set('type', category === i.id ? '' : i.id)}
                  className={cn(chip(category === i.id), 'h-9 font-bold')}
                >
                  {i.label}
                </button>
              ))}
            </div>
          </div>
          <div>
            <label htmlFor="dest-search" className="field-label">
              Search
            </label>
            <div className="relative">
              <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-ink-faint" aria-hidden="true" />
              <input
                id="dest-search"
                type="search"
                className="field-input pl-9"
                placeholder="Beach, museum, Hoboken…"
                value={q}
                onChange={(e) => set('q', e.target.value)}
              />
            </div>
          </div>
        </div>
        <p className="mb-5 text-sm font-bold text-ink-soft" aria-live="polite">
          {shown.length} {shown.length === 1 ? 'destination' : 'destinations'}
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
                  Outlet shopping, a family visit, a wedding venue or a place we haven’t listed — tell us your idea and we’ll plan a private trip around it.
                </p>
              </div>
              <div className="pt-6">
                <ButtonLink to="/plan-your-trip#builder">Create Your Own Adventure</ButtonLink>
              </div>
            </article>
          </li>
        </ul>
        <p className="mt-8 text-sm text-ink-soft">
          Distances are straight-line from our base, not driving distances. Opening hours, tickets and seasonal closures change — check each official website
          before you go.
        </p>
      </Section>
    </>
  )
}
