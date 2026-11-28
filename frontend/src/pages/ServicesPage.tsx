import { Link } from 'react-router-dom'
import { airports } from '../content/airports'
import { photos } from '../content/images'
import { services } from '../content/services'
import { ButtonLink } from '../components/ui/Button'
import { CtaPanel } from '../components/ui/CtaPanel'
import { PageHero } from '../components/ui/PageHero'
import { Section } from '../components/ui/Section'
import { ServiceIcon } from '../components/ui/ServiceIcon'
import { SmartImage } from '../components/ui/SmartImage'
import { usePageMeta } from '../hooks/usePageMeta'
import { cn } from '../lib/cn'

export default function ServicesPage() {
  usePageMeta()
  return (
    <>
      <PageHero
        photo={photos.openRoad}
        crumbs={[{ label: 'Home', to: '/' }, { label: 'Services' }]}
        title="Every ride. Every adventure."
        intro="Local rides, private travel and tours, airport transfers and point-to-point rides — all in one private SUV with a dedicated driver-host."
      />
      <Section>
        <div className="space-y-20 sm:space-y-28">
          {services.map((s, i) => (
            <article key={s.slug} className="grid items-center gap-8 lg:grid-cols-2 lg:gap-16">
              <SmartImage
                photo={s.photo}
                aspect={4 / 3}
                sizes="(min-width: 1024px) 50vw, 100vw"
                className={cn('aspect-[4/3] rounded-[var(--radius-media)]', i % 2 === 1 && 'lg:order-2')}
              />
              <div>
                <span className="grid h-12 w-12 place-items-center rounded-full bg-sky-100 text-navy-900">
                  <ServiceIcon name={s.icon} className="h-5 w-5" />
                </span>
                <h2 className="mt-5 text-3xl">
                  <Link to={s.redirectTo ?? `/services/${s.slug}`} className="hover:underline hover:decoration-2 hover:underline-offset-4">
                    {s.name}
                  </Link>
                </h2>
                <p className="mt-3 text-lg text-ink-soft">{s.intro[0]}</p>
                <ul className="mt-6 space-y-3">
                  {s.covers.map((c) => (
                    <li key={c.title} className="flex gap-3">
                      <span aria-hidden="true" className="mt-2.5 h-2 w-2 shrink-0 rounded-full bg-sunset-500" />
                      <span>
                        <strong className="font-extrabold text-navy-900">{c.title}</strong>
                        <span className="text-ink-soft"> — {c.text}</span>
                      </span>
                    </li>
                  ))}
                </ul>
                <div className="mt-8 flex flex-wrap gap-3">
                  <ButtonLink to={s.redirectTo ?? `/book?type=${s.bookingType}`}>
                    {s.redirectTo ? `Explore ${s.name.toLowerCase()}` : 'Book this service'}
                  </ButtonLink>
                  {!s.redirectTo && (
                    <ButtonLink to={`/services/${s.slug}`} variant="outline">
                      More about {s.name.toLowerCase()}
                    </ButtonLink>
                  )}
                </div>
              </div>
            </article>
          ))}
        </div>
      </Section>
      <Section tone="pavement" labelledBy="airports-title">
        <h2 id="airports-title" className="text-3xl">
          Airports we serve
        </h2>
        <ul className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {airports.map((a) => (
            <li key={a.slug}>
              <Link
                to={`/airports/${a.slug}`}
                className="block h-full rounded-[var(--radius-card)] bg-white p-5 ring-1 ring-line transition-shadow hover:shadow-card"
              >
                <span className="road-sign">{a.code}</span>
                <span className="mt-3 block text-lg font-extrabold text-navy-900">{a.shortName}</span>
                <span className="mt-1 block text-sm text-ink-soft">{a.location}</span>
              </Link>
            </li>
          ))}
        </ul>
      </Section>
      <div className="container-page py-16 sm:py-24">
        <CtaPanel />
      </div>
    </>
  )
}
