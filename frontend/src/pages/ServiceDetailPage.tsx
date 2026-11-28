import { Check } from 'lucide-react'
import { Link, Navigate, useParams } from 'react-router-dom'
import { airports } from '../content/airports'
import { faqs } from '../content/faqs'
import { getService, services } from '../content/services'
import { AccordionItem } from '../components/ui/Accordion'
import { ButtonLink } from '../components/ui/Button'
import { CtaPanel } from '../components/ui/CtaPanel'
import { PageHero } from '../components/ui/PageHero'
import { Section } from '../components/ui/Section'
import { ServiceIcon } from '../components/ui/ServiceIcon'
import { useSiteSettings } from '../hooks/SiteSettings'
import { usePageMeta } from '../hooks/usePageMeta'
import NotFoundPage from './NotFoundPage'

const relatedFaqs: Record<string, string[]> = {
  'airport-transfers': ['airport-pickup', 'flight-delay', 'luggage', 'request-confirmed'],
  'local-rides': ['request-confirmed', 'fares', 'hotels', 'private'],
  'intercity-transportation': ['fares', 'areas', 'luggage', 'one-suv'],
  'family-group-transportation': ['child-seats', 'groups', 'luggage', 'one-suv'],
  'private-travel': ['tours-custom', 'tours-tickets', 'fares', 'request-confirmed'],
  'corporate-events': ['request-confirmed', 'payment', 'changes', 'cancellation'],
}

export default function ServiceDetailPage() {
  const { slug = '' } = useParams()
  const service = getService(slug)
  usePageMeta()
  const { policies } = useSiteSettings()
  if (!service) return <NotFoundPage />
  // Local rides and private travel now have dedicated pages; keep old links working.
  if (service.redirectTo) return <Navigate to={service.redirectTo} replace />
  const faqList = (relatedFaqs[service.slug] ?? []).map((id) => faqs.find((f) => f.id === id)).filter((f) => f !== undefined)
  const others = services.filter((s) => s.slug !== service.slug)

  return (
    <>
      <PageHero
        photo={service.photo}
        crumbs={[{ label: 'Home', to: '/' }, { label: 'Services', to: '/services' }, { label: service.name }]}
        title={service.name}
        intro={service.summary}
      >
        <ButtonLink to={service.redirectTo ?? `/book?type=${service.bookingType}`} size="lg">
          Book {service.name.toLowerCase()}
        </ButtonLink>
      </PageHero>

      <Section>
        <div className="grid gap-12 lg:grid-cols-[1.2fr_0.8fr] lg:gap-16">
          <div>
            <div className="prose-gj text-lg">
              {service.intro.map((p) => (
                <p key={p.slice(0, 24)}>{p}</p>
              ))}
            </div>
            <h2 className="mt-12 text-2xl">What’s covered</h2>
            <ul className="mt-6 grid gap-4 sm:grid-cols-2">
              {service.covers.map((c) => (
                <li key={c.title} className="rounded-[var(--radius-card)] bg-pavement p-5">
                  <h3 className="text-lg">{c.title}</h3>
                  <p className="mt-1 text-ink-soft">{c.text}</p>
                </li>
              ))}
            </ul>
            {service.slug === 'airport-transfers' && (
              <>
                <h2 className="mt-12 text-2xl">Airport guides</h2>
                <ul className="mt-5 flex flex-wrap gap-3">
                  {airports.map((a) => (
                    <li key={a.slug}>
                      <Link to={`/airports/${a.slug}`} className="road-sign px-3 py-2 text-sm hover:-translate-y-0.5">
                        <span className="text-sky-400">{a.code}</span> {a.shortName}
                      </Link>
                    </li>
                  ))}
                </ul>
              </>
            )}
          </div>
          <aside className="lg:pt-2">
            <div className="rounded-[var(--radius-card)] p-6 ring-1 ring-line">
              <h2 className="text-xl">Good to know</h2>
              <ul className="mt-4 space-y-3">
                {service.goodToKnow.map((g) => (
                  <li key={g} className="flex gap-3 text-ink-soft">
                    <Check className="mt-0.5 h-5 w-5 shrink-0 text-success" aria-hidden="true" />
                    {g}
                  </li>
                ))}
              </ul>
            </div>
          </aside>
        </div>
      </Section>

      {faqList.length > 0 && (
        <Section tone="pavement" labelledBy="service-faq">
          <div className="grid gap-10 lg:grid-cols-[0.8fr_1.2fr]">
            <h2 id="service-faq" className="text-3xl">
              Common questions
            </h2>
            <div className="border-t border-line">
              {faqList.map((f) => (
                <AccordionItem key={f.id} question={f.question}>
                  <p>{f.answer(policies)}</p>
                </AccordionItem>
              ))}
            </div>
          </div>
        </Section>
      )}

      <Section labelledBy="other-services">
        <h2 id="other-services" className="text-2xl">
          Other services
        </h2>
        <ul className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
          {others.map((s) => (
            <li key={s.slug}>
              <Link
                to={`/services/${s.slug}`}
                className="flex h-full items-center gap-3 rounded-[var(--radius-card)] p-4 ring-1 ring-line transition-colors hover:bg-pavement"
              >
                <ServiceIcon name={s.icon} className="h-5 w-5 shrink-0 text-sky-700" />
                <span className="font-bold text-navy-900">{s.name}</span>
              </Link>
            </li>
          ))}
        </ul>
        <div className="mt-16">
          <CtaPanel bookTo={service.redirectTo ?? `/book?type=${service.bookingType}`} />
        </div>
      </Section>
    </>
  )
}
