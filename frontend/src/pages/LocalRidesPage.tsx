import {
  BadgeDollarSign,
  CalendarClock,
  Car,
  MapPin,
  ShieldCheck,
  ShoppingBag,
  Stethoscope,
  TrainFront,
  Utensils,
  Building2,
  Briefcase,
  Camera,
} from 'lucide-react'
import { useState } from 'react'
import { faqs } from '../content/faqs'
import { photos } from '../content/images'
import { LocalRideForm } from '../components/booking/LocalRideForm'
import { ContactButtons } from '../components/layout/ContactLinks'
import { AccordionItem } from '../components/ui/Accordion'
import { PageHero } from '../components/ui/PageHero'
import { Section, SectionHeading } from '../components/ui/Section'
import { useSiteSettings } from '../hooks/SiteSettings'
import { usePageMeta } from '../hooks/usePageMeta'
import { formatPrice } from '../lib/tours'

const USES = [
  { icon: ShoppingBag, text: 'Shopping trips' },
  { icon: Utensils, text: 'Restaurant visits' },
  { icon: Briefcase, text: 'Home to office' },
  { icon: Building2, text: 'Hotel pickups and drop-offs' },
  { icon: TrainFront, text: 'Train stations' },
  { icon: Stethoscope, text: 'Medical and personal appointments' },
  { icon: Camera, text: 'Local sightseeing' },
  { icon: Car, text: 'Nearby towns and cities' },
]

const EXAMPLE_ROUTES = ['Jersey City to Hoboken', 'Hoboken to Weehawken', 'Jersey City to Newark', 'Newark to Elizabeth', 'Edison to Woodbridge']

export default function LocalRidesPage() {
  usePageMeta()
  const [done, setDone] = useState(false)
  const { serviceArea, pricing, policies } = useSiteSettings()
  const localFaqs = faqs.filter((f) => ['request-confirmed', 'local-fare', 'local-instant', 'local-area'].includes(f.id))
  return (
    <>
      {!done && (
        <PageHero
          crumbs={[{ label: 'Home', to: '/' }, { label: 'Local rides' }]}
          title="Your Everyday Rides, Made Easier and More Affordable."
          intro="From quick local trips to nearby city journeys, enjoy convenient private transportation with gojerzy."
          photo={photos.jerseyCity}
        />
      )}
      <div id="request" className={done ? '' : 'container-page grid scroll-mt-24 gap-10 py-14 sm:py-20 lg:grid-cols-[1fr_22rem] lg:gap-14'}>
        <LocalRideForm onDone={setDone} />
        {!done && (
          <aside className="space-y-6">
            <div className="rounded-[var(--radius-card)] bg-pavement p-6">
              <h2 className="flex items-center gap-2 text-xl">
                <BadgeDollarSign className="h-5 w-5 text-sky-700" aria-hidden="true" /> Request your fare
              </h2>
              <p className="mt-2 text-ink-soft">
                Fares depend on distance, time, stops and the time of day. Send your trip and we reply with the fare before anything is booked.
              </p>
              {pricing.tours?.pointToPointFromCents ? (
                <p className="mt-2 font-bold">Private rides from {formatPrice(pricing.tours.pointToPointFromCents)}</p>
              ) : null}
            </div>
            <div className="rounded-[var(--radius-card)] p-6 ring-1 ring-line">
              <h2 className="flex items-center gap-2 text-xl">
                <CalendarClock className="h-5 w-5 text-sky-700" aria-hidden="true" /> Book ahead
              </h2>
              <p className="mt-2 text-ink-soft">
                We run one SUV, so rides are by request and subject to availability — we don’t offer instant pickups. The earlier you ask, the better the chance
                we’re free.
              </p>
            </div>
            <div className="rounded-[var(--radius-card)] p-6 ring-1 ring-line">
              <h2 className="flex items-center gap-2 text-xl">
                <MapPin className="h-5 w-5 text-sky-700" aria-hidden="true" /> Where we drive
              </h2>
              <p className="mt-2 text-ink-soft">
                {serviceArea.summary ||
                  `Based in ${serviceArea.startingPoint.name}. Ask us about your route — we’ll tell you straight away if it’s one we can do.`}
              </p>
              {serviceArea.towns.length > 0 && (
                <ul className="mt-3 flex flex-wrap gap-1.5">
                  {serviceArea.towns.map((t) => (
                    <li key={t} className="rounded-full bg-sky-50 px-2.5 py-0.5 text-sm font-bold text-navy-900">
                      {t}
                    </li>
                  ))}
                </ul>
              )}
            </div>
            <ContactButtons whatsappText="Hello gojerzy! I’d like to request a local ride." />
          </aside>
        )}
      </div>

      {!done && (
        <>
          <Section tone="pavement" labelledBy="uses-title">
            <SectionHeading id="uses-title" title="Rides for everyday life" intro="Private, door-to-door and in the same SUV every time." />
            <ul className="grid grid-cols-2 gap-4 md:grid-cols-4">
              {USES.map(({ icon: Icon, text }) => (
                <li key={text} className="flex items-center gap-3 rounded-[var(--radius-card)] bg-white p-4 font-bold ring-1 ring-line">
                  <Icon className="h-5 w-5 shrink-0 text-sky-700" aria-hidden="true" /> {text}
                </li>
              ))}
            </ul>
            <div className="mt-10">
              <h3 className="text-xl">Popular routes people ask about</h3>
              <ul className="mt-4 flex flex-wrap gap-2">
                {EXAMPLE_ROUTES.map((r) => (
                  <li key={r} className="road-sign">
                    {r}
                  </li>
                ))}
              </ul>
              <p className="mt-3 text-sm text-ink-soft">Examples only — availability and coverage are confirmed for each request.</p>
            </div>
          </Section>

          <Section labelledBy="rules-title">
            <div className="grid gap-10 lg:grid-cols-2">
              <div>
                <h2 id="rules-title" className="flex items-center gap-3 text-3xl">
                  <ShieldCheck className="h-7 w-7 text-sky-700" aria-hidden="true" /> Good to know
                </h2>
                <ul className="mt-6 space-y-3 text-ink-soft">
                  <li>A request is not a confirmed booking. Your ride is booked once we confirm the fare and time with you.</li>
                  <li>We don’t offer instant pickups or round-the-clock dispatch — please request your ride in advance.</li>
                  <li>Local rides share one schedule with our private trips, so popular times fill up.</li>
                  <li>Payment: {policies.payment ?? 'we explain payment options when we confirm your ride.'}</li>
                  <li>Changes and cancellations: {policies.cancellation ?? 'we explain our cancellation terms when we confirm your ride.'}</li>
                </ul>
              </div>
              <div className="border-t border-line">
                {localFaqs.map((f) => (
                  <AccordionItem key={f.id} question={f.question}>
                    <p>{f.answer(policies)}</p>
                  </AccordionItem>
                ))}
              </div>
            </div>
          </Section>
        </>
      )}
    </>
  )
}
