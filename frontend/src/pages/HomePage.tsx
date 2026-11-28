import { ArrowRight, ArrowUpRight, CalendarRange, Compass, Map, MessageCircle, Plane, Route, Sparkles } from 'lucide-react'
import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { site } from '../config/site'
import { airports } from '../content/airports'
import { regionLabels, regionOrder, type Region } from '../content/destinations'
import { faqs } from '../content/faqs'
import { photos } from '../content/images'
import { interests } from '../content/interests'
import { testimonials } from '../content/testimonials'
import { QuickBookingForm } from '../components/home/QuickBookingForm'
import { ContactButtons } from '../components/layout/ContactLinks'
import { RouteBanner } from '../components/brand/RouteLine'
import { ExperienceCard } from '../components/travel/ExperienceCard'
import { AccordionItem } from '../components/ui/Accordion'
import { ButtonLink } from '../components/ui/Button'
import { DestinationCard } from '../components/ui/DestinationCard'
import { Section, SectionHeading } from '../components/ui/Section'
import { SmartImage } from '../components/ui/SmartImage'
import { SuvShowcase } from '../components/vehicle/SuvShowcase'
import { useSiteSettings } from '../hooks/SiteSettings'
import { usePageMeta } from '../hooks/usePageMeta'
import type { Interest } from '../lib/booking'
import { cn } from '../lib/cn'
import { whatsappLink } from '../lib/whatsapp'

export default function HomePage() {
  usePageMeta()
  return (
    <>
      <Hero />
      <QuickRide />
      <PlanYourTrip />
      <PopularExperiences />
      <ExploreDestinations />
      <Section tone="pavement" labelledBy="suv-title">
        <SuvShowcase />
      </Section>
      <HowItWorks />
      <TripsByLength />
      <CustomizeJourney />
      <AirportTransfers />
      <Testimonials />
      <FaqPreview />
      <ClosingCta />
    </>
  )
}

/* 1–2. Hero with the two services, styled as overhead guide signs. */
function Hero() {
  return (
    <section aria-labelledby="hero-title" className="relative isolate overflow-hidden bg-navy-950 text-white">
      <SmartImage photo={photos.heroSkyline} aspect={16 / 9} priority className="absolute inset-0 -z-20 h-full w-full" />
      <div className="absolute inset-0 -z-10 bg-gradient-to-b from-navy-950/80 via-navy-950/50 to-navy-950/95" />
      <div className="container-page pt-28 pb-14 sm:pt-36 lg:pt-40 lg:pb-20">
        <h1 id="hero-title" className="max-w-4xl text-[2.9rem] leading-[0.95] font-black tracking-[-0.035em] text-white sm:text-6xl lg:text-[5.2rem]">
          Every Ride. Every Adventure.
        </h1>
        <p className="mt-6 max-w-2xl text-lg text-sky-100/90 sm:text-xl">
          From a quick ride around town to an unforgettable multi-day adventure, gojerzy takes you there.
        </p>

        <div className="mt-10 grid gap-4 md:grid-cols-2 lg:mt-14 lg:gap-6">
          <GuideSign
            to="/local-rides"
            exit="Local"
            title="Local Rides & Quick Trips"
            text="Your everyday transportation, made easier and more affordable."
            cta="Book a Quick Ride"
            arrow={<ArrowRight className="h-8 w-8" aria-hidden="true" />}
          />
          <GuideSign
            to="/plan-your-trip"
            exit="Travel"
            title="Private Travel & Tours"
            text="Explore destinations with a private SUV, dedicated driver and personalized travel plan."
            cta="Plan Your Journey"
            arrow={<ArrowUpRight className="h-8 w-8" aria-hidden="true" />}
            accent
          />
        </div>
      </div>
    </section>
  )
}

function GuideSign({
  to,
  exit,
  title,
  text,
  cta,
  arrow,
  accent,
}: {
  to: string
  exit: string
  title: string
  text: string
  cta: string
  arrow: React.ReactNode
  accent?: boolean
}) {
  return (
    <Link
      to={to}
      className={cn(
        'group relative flex flex-col rounded-[var(--radius-card)] p-6 shadow-lift ring-4 ring-white/90 ring-inset transition-transform hover:-translate-y-1 sm:p-8',
        accent ? 'bg-sky-700' : 'bg-navy-800',
      )}
    >
      <span className="absolute -top-3 left-6 rounded-md bg-sunset-500 px-2.5 py-0.5 text-sm font-black text-navy-950 shadow">{exit}</span>
      <span className="flex items-start justify-between gap-4">
        <span className="text-2xl leading-tight font-black text-white sm:text-[2rem]">{title}</span>
        <span className="mt-1 shrink-0 text-white transition-transform group-hover:translate-x-1">{arrow}</span>
      </span>
      <span className="mt-3 max-w-md text-sky-100/90">{text}</span>
      <span className="mt-6 inline-flex w-fit items-center rounded-full bg-sunset-500 px-5 py-2.5 font-extrabold text-navy-950 group-hover:bg-sunset-400">
        {cta}
      </span>
    </Link>
  )
}

/* 3. Quick local ride. */
function QuickRide() {
  const { contact } = useSiteSettings()
  const steps = [
    { title: 'Book a local ride', text: 'Shopping, appointments, stations, restaurants or the next town over.' },
    { title: 'Enter pickup and drop-off', text: 'Add stops if you need them. We show the route when Google Maps is connected.' },
    { title: 'Request your fare', text: 'We confirm the fare and availability before your ride is booked.' },
  ]
  return (
    <Section labelledBy="quick-ride-title">
      <div className="grid items-start gap-10 lg:grid-cols-[1fr_26rem] lg:gap-16">
        <div>
          <h2 id="quick-ride-title" className="text-3xl sm:text-4xl">
            Need a Quick Ride?
          </h2>
          <p className="mt-4 max-w-xl text-lg text-ink-soft">
            Whether it is a short trip around town, a shopping visit, a restaurant outing or transportation to a nearby city, gojerzy makes your everyday
            journey easier.
          </p>
          <ol className="mt-8 space-y-5">
            {steps.map((s, i) => (
              <li key={s.title} className="flex gap-4">
                <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-navy-900 font-black text-white">{i + 1}</span>
                <div>
                  <h3 className="text-lg">{s.title}</h3>
                  <p className="text-ink-soft">{s.text}</p>
                </div>
              </li>
            ))}
          </ol>
          <div className="mt-8 flex flex-wrap gap-3">
            <ButtonLink to="/local-rides" variant="secondary">
              Local rides in detail
            </ButtonLink>
            {contact.whatsapp && (
              <a
                href={whatsappLink(contact.whatsapp, 'Hello gojerzy! I’d like to request a local ride.')}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex h-12 items-center gap-2 rounded-full px-4 font-extrabold text-whatsapp hover:bg-pavement"
              >
                <MessageCircle className="h-5 w-5" aria-hidden="true" /> Contact us on WhatsApp
              </a>
            )}
          </div>
        </div>
        <QuickBookingForm />
      </div>
    </Section>
  )
}

/* 4. Plan Your Trip — a short version of the planner that hands off to /plan-your-trip. */
const LENGTHS = [
  { id: 'half_day', label: 'Half day' },
  { id: 'full_day', label: 'Full day' },
  { id: '2', label: '2 days' },
  { id: '3', label: '3 days' },
] as const

function PlanYourTrip() {
  const navigate = useNavigate()
  const [length, setLength] = useState<(typeof LENGTHS)[number]['id']>('full_day')
  const [picked, setPicked] = useState<Interest[]>([])
  const toggle = (id: Interest) => setPicked((p) => (p.includes(id) ? p.filter((x) => x !== id) : [...p, id]))
  const go = () => {
    const q = new URLSearchParams({ length })
    if (picked.length) q.set('interests', picked.join(','))
    navigate(`/plan-your-trip?${q.toString()}`)
  }
  return (
    <section aria-labelledby="plan-title" className="relative overflow-hidden bg-navy-900 text-white">
      <div className="container-page grid gap-10 py-16 sm:py-24 lg:grid-cols-[0.9fr_1.1fr] lg:gap-16">
        <div>
          <p className="text-lg font-extrabold text-sky-400">Discover More. We Plan. You Explore.</p>
          <h2 id="plan-title" className="mt-2 text-3xl text-white sm:text-5xl">
            Plan Your Perfect Journey
          </h2>
          <p className="mt-4 max-w-lg text-lg text-sky-100/85">
            No need to research destinations, connect rides or work out routes. Tell us the kind of trip you want — we suggest a day-by-day plan and drive you
            there.
          </p>
          <p className="mt-4 max-w-lg text-sm text-sky-100/70">
            Suggestions come from our own destination guide. We refine every plan with you before anything is booked.
          </p>
        </div>
        <div className="rounded-[1.5rem] bg-white p-6 text-ink shadow-lift sm:p-8">
          <fieldset>
            <legend className="field-label">How much time do you have?</legend>
            <div className="mt-1 grid grid-cols-2 gap-2 sm:grid-cols-4">
              {LENGTHS.map((l) => (
                <label
                  key={l.id}
                  className={cn(
                    'cursor-pointer rounded-xl px-3 py-3 text-center font-extrabold ring-2 has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-sky-500',
                    length === l.id ? 'bg-navy-900 text-white ring-navy-900' : 'ring-line hover:ring-navy-600/40',
                  )}
                >
                  <input type="radio" name="home-length" className="sr-only" checked={length === l.id} onChange={() => setLength(l.id)} />
                  {l.label}
                </label>
              ))}
            </div>
          </fieldset>
          <fieldset className="mt-6">
            <legend className="field-label">What would you love to see?</legend>
            <div className="mt-1 flex flex-wrap gap-2">
              {interests.map((i) => (
                <label
                  key={i.id}
                  className={cn(
                    'cursor-pointer rounded-full px-3.5 py-1.5 text-sm font-bold ring-2 has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-sky-500',
                    picked.includes(i.id) ? 'bg-sky-700 text-white ring-sky-700' : 'ring-line hover:ring-navy-600/40',
                  )}
                >
                  <input type="checkbox" className="sr-only" checked={picked.includes(i.id)} onChange={() => toggle(i.id)} />
                  {i.label}
                </label>
              ))}
            </div>
          </fieldset>
          <button
            type="button"
            onClick={go}
            className="mt-7 inline-flex h-14 w-full items-center justify-center gap-2 rounded-full bg-sunset-500 px-7 text-[1.0625rem] font-extrabold text-navy-950 hover:bg-sunset-400"
          >
            <Sparkles className="h-5 w-5" aria-hidden="true" /> Suggest my itinerary
          </button>
        </div>
      </div>
    </section>
  )
}

/* 5. Ready-made experiences. */
function PopularExperiences() {
  const { experiences } = useSiteSettings()
  const featured = experiences.filter((e) => e.featured).slice(0, 4)
  const list = featured.length >= 3 ? featured : experiences.slice(0, 4)
  return (
    <Section labelledBy="experiences-title">
      <SectionHeading
        id="experiences-title"
        title="Popular travel experiences"
        intro="Ready-made plans to start from — every stop is optional and we shape the day around you."
        action={
          <ButtonLink to="/tours" variant="outline">
            All experiences
          </ButtonLink>
        }
      />
      <ul className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
        {list.map((e) => (
          <li key={e.slug} className="flex">
            <ExperienceCard experience={e} />
          </li>
        ))}
      </ul>
    </Section>
  )
}

/* 6. Destination discovery. */
function ExploreDestinations() {
  const { destinations } = useSiteSettings()
  const [region, setRegion] = useState<Region>('new-jersey')
  const list = destinations.filter((d) => d.region === region).slice(0, 6)
  return (
    <Section tone="pavement" labelledBy="explore-title">
      <SectionHeading
        id="explore-title"
        title="Explore destinations"
        intro={`${destinations.length} places across New Jersey, New York, Pennsylvania and beyond — with why to go, when to go and what to combine.`}
        action={
          <ButtonLink to="/destinations" variant="outline">
            Destination guide
          </ButtonLink>
        }
      />
      <div role="tablist" aria-label="Region" className="mb-6 flex flex-wrap gap-2">
        {regionOrder.map((r) => (
          <button
            key={r}
            role="tab"
            type="button"
            aria-selected={region === r}
            onClick={() => setRegion(r)}
            className={cn(
              'rounded-full px-4 py-2 text-sm font-extrabold ring-2',
              region === r ? 'bg-navy-900 text-white ring-navy-900' : 'bg-white ring-line hover:ring-navy-600/40',
            )}
          >
            {regionLabels[r]}
          </button>
        ))}
      </div>
      <ul className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3" role="tabpanel" aria-label={regionLabels[region]}>
        {list.map((d) => (
          <li key={d.slug} className="flex">
            <DestinationCard destination={d} />
          </li>
        ))}
      </ul>
    </Section>
  )
}

/* 8. How gojerzy works. */
function HowItWorks() {
  const items = [
    { icon: Map, title: 'Plan', text: 'We help you discover the best places and plan your itinerary.' },
    { icon: Route, title: 'Ride', text: 'Travel in a private SUV with your dedicated driver.' },
    { icon: Compass, title: 'Explore', text: 'Enjoy your destinations at your own pace, with flexible stops and personalized experiences.' },
  ]
  return (
    <Section labelledBy="how-title">
      <SectionHeading id="how-title" title="More than a ride. It’s your personal travel experience." />
      <ol className="grid gap-6 md:grid-cols-3">
        {items.map(({ icon: Icon, title, text }, i) => (
          <li key={title} className="relative rounded-[var(--radius-card)] bg-pavement p-6 sm:p-8">
            <span className="text-sm font-black text-sunset-600">Step {i + 1}</span>
            <Icon className="mt-3 h-8 w-8 text-sky-700" aria-hidden="true" />
            <h3 className="mt-3 text-2xl">{title}</h3>
            <p className="mt-2 text-ink-soft">{text}</p>
          </li>
        ))}
      </ol>
      <div className="mt-8 rounded-[var(--radius-card)] p-6 ring-1 ring-line sm:p-8">
        <h3 className="text-xl">Your driver-host</h3>
        <p className="mt-2 max-w-3xl text-ink-soft">
          Along with the driving, your host shares local suggestions, route ideas, photo stops and places to eat, and keeps the plan flexible on the day. Unless
          your quote says otherwise, trips are private transportation with a driver-host, not licensed guided tours — if you’d like a licensed guide or a guided
          attraction tour, we can help you arrange it separately, at extra cost.
        </p>
      </div>
    </Section>
  )
}

/* 9. Featured 1-, 2- and 3-day trips. */
function TripsByLength() {
  const { experiences } = useSiteSettings()
  const groups = [
    { label: '1-day trips', match: (min: number) => min === 1 },
    { label: '2-day trips', match: (min: number) => min === 2 },
    { label: '3-day trips', match: (min: number) => min >= 3 },
  ]
  return (
    <Section tone="pavement" labelledBy="lengths-title">
      <SectionHeading
        id="lengths-title"
        title="Day trips, weekends and road trips"
        intro="Pick a length to start. Multi-day trips include rest time for your driver and overnight planning."
      />
      <div className="grid gap-6 lg:grid-cols-3">
        {groups.map((g) => {
          const list = experiences.filter((e) => g.match(e.minDays))
          if (!list.length) return null
          return (
            <section key={g.label} aria-label={g.label} className="rounded-[var(--radius-card)] bg-white p-6 ring-1 ring-line">
              <h3 className="flex items-center gap-2 text-xl">
                <CalendarRange className="h-5 w-5 text-sky-700" aria-hidden="true" /> {g.label}
              </h3>
              <ul className="mt-4 divide-y divide-line">
                {list.map((e) => (
                  <li key={e.slug} className="py-3">
                    <Link to={`/experiences/${e.slug}`} className="group flex items-start justify-between gap-3">
                      <span>
                        <span className="block font-extrabold group-hover:underline group-hover:underline-offset-4">{e.name}</span>
                        <span className="block text-sm text-ink-soft">{e.lengthLabel}</span>
                      </span>
                      <ArrowRight className="mt-1 h-4 w-4 shrink-0 text-ink-faint group-hover:text-navy-900" aria-hidden="true" />
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          )
        })}
      </div>
    </Section>
  )
}

/* 10. Customize your own journey. */
function CustomizeJourney() {
  const sample = [
    ['9:00 AM', 'Pickup from your hotel'],
    ['10:00 AM', 'Liberty State Park'],
    ['11:30 AM', 'Jersey City waterfront'],
    ['1:00 PM', 'Lunch break'],
    ['2:30 PM', 'Hoboken waterfront'],
    ['4:00 PM', 'Weehawken skyline viewpoint'],
  ]
  return (
    <Section labelledBy="custom-title">
      <div className="grid items-center gap-10 lg:grid-cols-2 lg:gap-16">
        <div>
          <h2 id="custom-title" className="text-3xl sm:text-4xl">
            Customize your own journey
          </h2>
          <p className="mt-4 text-lg text-ink-soft">
            Pick destinations, split them into days, reorder stops, add lunch and rest breaks and adjust every time. Then send the whole plan as one booking
            request.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <ButtonLink to="/plan-your-trip#builder" size="lg">
              Create Your Own Adventure
            </ButtonLink>
            <ButtonLink to="/destinations" size="lg" variant="outline">
              Browse destinations
            </ButtonLink>
          </div>
        </div>
        <figure className="rounded-[1.5rem] bg-pavement p-6 sm:p-8">
          <figcaption className="text-sm font-extrabold text-ink-soft">Example plan — every time is adjustable</figcaption>
          <p className="mt-2 text-xl font-black">Day 1 — New Jersey discovery</p>
          <ol className="mt-4 space-y-3">
            {sample.map(([t, name], i) => (
              <li key={t} className="grid grid-cols-[5.5rem_1rem_1fr] items-center gap-3">
                <span className="text-sm font-bold text-ink-soft tabular-nums">{t}</span>
                <span aria-hidden="true" className={cn('h-3 w-3 rounded-full', i === 0 ? 'bg-navy-900' : 'bg-sunset-500')} />
                <span className="font-bold">{name}</span>
              </li>
            ))}
          </ol>
        </figure>
      </div>
    </Section>
  )
}

/* 11. Airport transfers (secondary). */
function AirportTransfers() {
  return (
    <Section tone="pavement" labelledBy="airport-title">
      <div className="grid gap-8 lg:grid-cols-[1fr_1.1fr] lg:items-center">
        <div>
          <h2 id="airport-title" className="flex items-center gap-3 text-3xl sm:text-4xl">
            <Plane className="h-8 w-8 text-sky-700" aria-hidden="true" /> Airport transfers
          </h2>
          <p className="mt-4 text-lg text-ink-soft">
            Private pickups and drop-offs at Newark, JFK, LaGuardia and Philadelphia. Arriving for a holiday? Ask for sightseeing on the way from the airport,
            when the schedule allows.
          </p>
          <ButtonLink to="/book?type=airport_transfer" className="mt-6" variant="secondary">
            Request an airport transfer
          </ButtonLink>
        </div>
        <ul className="grid gap-3 sm:grid-cols-2">
          {airports.map((a) => (
            <li key={a.code}>
              <Link
                to={`/airports/${a.slug}`}
                className="flex items-center gap-3 rounded-[var(--radius-card)] bg-white p-4 ring-1 ring-line hover:ring-navy-600/40"
              >
                <span className="road-sign shrink-0">
                  <span className="text-sky-400">{a.code}</span>
                </span>
                <span className="font-bold">{a.shortName}</span>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </Section>
  )
}

/* 12. Genuine reviews only. */
function Testimonials() {
  if (testimonials.length === 0) {
    if (!site.googleReviewsUrl) return null
    return (
      <div className="container-page py-10 text-center">
        <a href={site.googleReviewsUrl} target="_blank" rel="noopener noreferrer" className="font-bold text-navy-900 underline decoration-2 underline-offset-4">
          Read our reviews on Google
        </a>
      </div>
    )
  }
  return (
    <Section labelledBy="reviews-title">
      <SectionHeading id="reviews-title" title="What our customers say" />
      <ul className="grid gap-6 md:grid-cols-3">
        {testimonials.map((t) => (
          <li key={t.name + t.quote.slice(0, 12)}>
            <figure className="h-full rounded-[var(--radius-card)] bg-pavement p-6">
              <blockquote className="text-lg text-navy-900">“{t.quote}”</blockquote>
              <figcaption className="mt-4 text-sm text-ink-soft">
                <span className="font-bold text-navy-900">{t.name}</span>
                {t.context && <span className="block">{t.context}</span>}
              </figcaption>
            </figure>
          </li>
        ))}
      </ul>
    </Section>
  )
}

/* 13. FAQ. */
function FaqPreview() {
  const { policies } = useSiteSettings()
  const featured = faqs.filter((f) => f.featured)
  return (
    <Section labelledBy="faq-title">
      <div className="grid gap-10 lg:grid-cols-[0.8fr_1.2fr] lg:gap-16">
        <div>
          <h2 id="faq-title" className="text-3xl sm:text-4xl">
            Questions, answered
          </h2>
          <p className="mt-4 text-lg text-ink-soft">Can’t find what you need? Send us a message and we’ll get back to you.</p>
          <div className="mt-6 flex flex-wrap gap-3">
            <ButtonLink to="/faq" variant="outline">
              All questions
            </ButtonLink>
            <ContactButtons className="contents" />
          </div>
        </div>
        <div className="border-t border-line">
          {featured.map((f) => (
            <AccordionItem key={f.id} question={f.question}>
              <p>{f.answer(policies)}</p>
            </AccordionItem>
          ))}
        </div>
      </div>
    </Section>
  )
}

/* 14. Final call to action. */
function ClosingCta() {
  return (
    <section aria-labelledby="cta-title" className="relative overflow-hidden bg-sunset-500 text-navy-950">
      <RouteBanner
        pin="#0E2240"
        pinDot="#ffffff"
        className="pointer-events-none absolute right-6 bottom-6 hidden w-[34rem] text-navy-900/40 md:block lg:right-[6%]"
      />
      <div className="container-page relative py-16 sm:py-20">
        <h2 id="cta-title" className="max-w-xl text-4xl text-navy-950 sm:text-5xl">
          Your journey. Your way.
        </h2>
        <p className="mt-4 max-w-lg text-lg text-navy-900/85">
          A quick ride across town or a few days on the road — tell us what you need and we’ll confirm the details with you.
        </p>
        <div className="mt-8 flex flex-wrap gap-3">
          <ButtonLink to="/local-rides" size="lg" variant="secondary">
            Book a Quick Ride
          </ButtonLink>
          <ButtonLink to="/plan-your-trip" size="lg" variant="outline">
            Plan Your Journey
          </ButtonLink>
          <ContactButtons size="lg" callVariant="ghost" className="contents" />
        </div>
      </div>
    </section>
  )
}
