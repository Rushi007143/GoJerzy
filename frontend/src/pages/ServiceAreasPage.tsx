import { Link } from 'react-router-dom'
import { airports } from '../content/airports'
import { photos } from '../content/images'
import { serviceAreas } from '../content/serviceAreas'
import { CtaPanel } from '../components/ui/CtaPanel'
import { PageHero } from '../components/ui/PageHero'
import { usePageMeta } from '../hooks/usePageMeta'

export default function ServiceAreasPage() {
  usePageMeta()
  return (
    <>
      <PageHero
        photo={photos.libertyStatePark}
        crumbs={[{ label: 'Home', to: '/' }, { label: 'Service areas' }]}
        title="Where we drive"
        intro="Based in New Jersey, serving Hudson County, North and Central Jersey, New York City and longer trips on request."
      />
      <div className="container-page space-y-16 py-16 sm:py-24">
        {serviceAreas.map((g) => (
          <section key={g.id} aria-labelledby={`${g.id}-title`} className="grid gap-8 lg:grid-cols-[18rem_1fr] lg:gap-16">
            <div>
              <h2 id={`${g.id}-title`} className="text-3xl">
                {g.title}
              </h2>
              <p className="mt-3 text-ink-soft">{g.intro}</p>
            </div>
            <div>
              <ul className="grid gap-x-10 gap-y-6 sm:grid-cols-2">
                {g.places.map((p) => (
                  <li key={p.name} className="border-l-[3px] border-sky-500 pl-4">
                    <h3 className="text-lg">{p.name}</h3>
                    <p className="mt-1 text-ink-soft">{p.text}</p>
                  </li>
                ))}
              </ul>
              {g.note && <p className="mt-6 text-sm text-ink-faint">{g.note}</p>}
            </div>
          </section>
        ))}
        <section aria-labelledby="areas-airports" className="grid gap-8 lg:grid-cols-[18rem_1fr] lg:gap-16">
          <h2 id="areas-airports" className="text-3xl">
            Airports
          </h2>
          <ul className="flex flex-wrap gap-3">
            {airports.map((a) => (
              <li key={a.slug}>
                <Link to={`/airports/${a.slug}`} className="road-sign px-3 py-2 text-sm">
                  <span className="text-sky-400">{a.code}</span> {a.shortName}
                </Link>
              </li>
            ))}
          </ul>
        </section>
        <CtaPanel title="Don’t see your town?" text="Send a request with your pickup address and we’ll let you know if we can get you there." />
      </div>
    </>
  )
}
