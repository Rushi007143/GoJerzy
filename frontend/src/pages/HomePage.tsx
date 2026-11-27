import { BadgeCheck, Baby, Luggage, MapPinned, MessageCircle, ShieldCheck, Clock } from 'lucide-react'
import { Link } from 'react-router-dom'
import { vehicles } from '../config/vehicles'
import { site } from '../config/site'
import { airports } from '../content/airports'
import { faqs } from '../content/faqs'
import { photos } from '../content/images'
import { services } from '../content/services'
import { testimonials } from '../content/testimonials'
import { QuickBookingForm } from '../components/home/QuickBookingForm'
import { ContactButtons } from '../components/layout/ContactLinks'
import { RouteBanner } from '../components/brand/RouteLine'
import { VehicleArt } from '../components/brand/VehicleArt'
import { AccordionItem } from '../components/ui/Accordion'
import { ButtonLink } from '../components/ui/Button'
import { driveLabel, tourRequestLink } from '../components/ui/DestinationCard'
import { Section, SectionHeading } from '../components/ui/Section'
import { ServiceIcon } from '../components/ui/ServiceIcon'
import { SmartImage } from '../components/ui/SmartImage'
import { useSiteSettings } from '../hooks/SiteSettings'
import { usePageMeta } from '../hooks/usePageMeta'
import { cn } from '../lib/cn'
import { formatPrice } from '../lib/tours'

export default function HomePage() {
  usePageMeta()
  return (
    <>
      <Hero />
      <PopularDestinations />
      <ServicesOverview />
      <FeaturedTours />
      <WhyAndHow />
      <VehicleShowcase />
      <Testimonials />
      <FaqPreview />
      <ClosingCta />
    </>
  )
}

function Hero() {
  return (
    <section aria-labelledby="hero-title" className="relative isolate overflow-hidden bg-navy-950 text-white">
      <SmartImage photo={photos.heroSkyline} aspect={16 / 9} priority className="absolute inset-0 -z-20 h-full w-full" />
      <div className="absolute inset-0 -z-10 bg-gradient-to-b from-navy-950/75 via-navy-950/45 to-navy-950/90 lg:bg-gradient-to-r lg:from-navy-950/85 lg:via-navy-950/45 lg:to-navy-950/10" />
      <div className="container-page grid items-center gap-10 pb-12 pt-28 sm:pt-36 lg:min-h-[46rem] lg:grid-cols-[1.15fr_0.85fr] lg:gap-14 lg:pb-16 lg:pt-32">
        <div>
          <h1 id="hero-title" className="text-[2.75rem] font-black leading-[0.98] tracking-[-0.035em] text-white sm:text-6xl lg:text-[4.6rem]">
            <span className="block">Explore More.</span>
            <span className="block">Travel Better.</span>
            <span className="block">Ride with gojerzy.</span>
          </h1>
          <p className="mt-6 max-w-xl text-lg text-sky-100/90 sm:text-xl">
            From airport pickups to unforgettable city adventures, gojerzy makes traveling around New Jersey, New York, and beyond easier and more comfortable.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <ButtonLink to="/book" size="lg">
              Book Your Ride
            </ButtonLink>
            <ButtonLink to="/tours" size="lg" variant="outline-light">
              Explore Our Tours
            </ButtonLink>
          </div>
        </div>
        <QuickBookingForm />
      </div>
      <div className="border-t border-white/10 bg-navy-950/60 backdrop-blur-sm">
        <div className="container-page flex flex-wrap items-center gap-x-4 gap-y-3 py-4">
          <p className="text-sm font-bold text-sky-100/80">Airport transfers</p>
          <ul className="flex flex-wrap gap-2">
            {airports.map((a) => (
              <li key={a.code}>
                <Link to={`/airports/${a.slug}`} className="road-sign transition-transform hover:-translate-y-0.5" aria-label={`${a.name} transfers`}>
                  <span className="text-sky-400">{a.code}</span>
                  <span>{a.signLabel}</span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  )
}

const HOME_DESTINATIONS = ['statue-of-liberty', 'manhattan', 'central-park', 'brooklyn-bridge', 'hoboken']

function PopularDestinations() {
  const { destinations } = useSiteSettings()
  const picks = HOME_DESTINATIONS.map((slug) => destinations.find((d) => d.slug === slug)).filter((d) => d !== undefined)
  return (
    <Section labelledBy="destinations-title">
      <SectionHeading
        id="destinations-title"
        title="Where to next?"
        intro="Landmarks, waterfronts and neighborhoods a short ride from Jersey City — we’ll handle the driving and parking."
        action={
          <ButtonLink to="/tours" variant="outline">
            See all destinations
          </ButtonLink>
        }
      />
      <ul className="-mx-5 flex snap-x snap-mandatory gap-4 overflow-x-auto px-5 pb-2 sm:mx-0 sm:grid sm:grid-cols-2 sm:overflow-visible sm:px-0 lg:grid-cols-4 lg:grid-rows-2">
        {picks.map((d, i) => (
          <li key={d.slug} className={cn('w-[78%] shrink-0 snap-start sm:w-auto', i === 0 && 'sm:col-span-2 lg:row-span-2')}>
            <Link to={`/tours/${d.slug}`} className="group relative block h-full overflow-hidden rounded-[var(--radius-media)]">
              <SmartImage
                photo={d.photo}
                aspect={i === 0 ? 1 : 4 / 3}
                sizes={i === 0 ? '(min-width: 1024px) 50vw, 100vw' : '(min-width: 1024px) 25vw, 80vw'}
                className={cn('h-full', i === 0 ? 'aspect-[4/3] lg:aspect-auto lg:min-h-[34rem]' : 'aspect-[4/3]')}
                imgClassName="transition-transform duration-500 group-hover:scale-[1.04]"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-navy-950/90 via-navy-950/20 to-transparent" />
              <div className="absolute inset-x-0 bottom-0 p-5">
                {driveLabel(d) && <span className="road-sign mb-3">{driveLabel(d)}</span>}
                <h3 className={cn('text-white', i === 0 ? 'text-3xl' : 'text-xl')}>{d.name}</h3>
                {i === 0 && <p className="mt-2 hidden max-w-md text-sky-100/90 sm:block">{d.summary}</p>}
              </div>
            </Link>
          </li>
        ))}
      </ul>
    </Section>
  )
}

function ServicesOverview() {
  return (
    <Section tone="pavement" labelledBy="services-title">
      <div className="grid gap-12 lg:grid-cols-[0.9fr_1.1fr] lg:gap-16">
        <div className="lg:sticky lg:top-28 lg:self-start">
          <h2 id="services-title" className="text-3xl sm:text-4xl">
            Rides for every part of your trip
          </h2>
          <p className="mt-4 text-lg text-ink-soft">
            Airport runs, everyday rides, long-distance trips and full days out — always private, in a spacious SUV or family van.
          </p>
          <SmartImage
            photo={photos.luggage}
            aspect={4 / 3}
            sizes="(min-width: 1024px) 40vw, 100vw"
            className="mt-8 hidden aspect-[4/3] rounded-[var(--radius-media)] lg:block"
          />
        </div>
        <ul className="divide-y divide-line border-y border-line">
          {services.map((s) => (
            <li key={s.slug}>
              <Link to={`/services/${s.slug}`} className="group flex gap-5 py-6 sm:py-7">
                <span className="grid h-12 w-12 shrink-0 place-items-center rounded-full bg-white text-navy-900 ring-1 ring-line transition-colors group-hover:bg-sunset-500">
                  <ServiceIcon name={s.icon} className="h-5 w-5" />
                </span>
                <span>
                  <span className="block text-xl font-extrabold text-navy-900 group-hover:underline group-hover:decoration-2 group-hover:underline-offset-4">
                    {s.name}
                  </span>
                  <span className="mt-1 block text-ink-soft">{s.summary}</span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </Section>
  )
}

function FeaturedTours() {
  const { destinations } = useSiteSettings()
  const tours = destinations.filter((d) => d.region === 'long-distance' && d.featured).slice(0, 3)
  if (tours.length === 0) return null
  return (
    <Section labelledBy="featured-tours-title">
      <SectionHeading
        id="featured-tours-title"
        title="Day trips worth the drive"
        intro="Private tours beyond the city — you choose the stops and the pace, we plan the route and do the driving."
        action={
          <ButtonLink to="/book?service=private_tour" variant="outline">
            Plan a custom tour
          </ButtonLink>
        }
      />
      <div className="grid gap-6 md:grid-cols-3">
        {tours.map((d) => (
          <article key={d.slug} className="flex flex-col">
            <Link to={`/tours/${d.slug}`} className="group block overflow-hidden rounded-[var(--radius-media)]" tabIndex={-1} aria-hidden="true">
              <SmartImage
                photo={d.photo}
                aspect={3 / 2}
                sizes="(min-width: 768px) 33vw, 100vw"
                className="aspect-[3/2]"
                imgClassName="transition-transform duration-500 group-hover:scale-[1.04]"
              />
            </Link>
            <div className="mt-4 flex flex-wrap items-center gap-2">
              {driveLabel(d) && <span className="road-sign">{driveLabel(d)}</span>}
              <span className="text-sm font-bold text-ink-soft">{d.suggestedDuration}</span>
            </div>
            <h3 className="mt-3 text-2xl">
              <Link to={`/tours/${d.slug}`} className="hover:underline hover:decoration-2 hover:underline-offset-4">
                {d.name}
              </Link>
            </h3>
            <p className="mt-2 text-ink-soft">{d.summary}</p>
            {d.startingPriceCents !== null && <p className="mt-2 font-extrabold">From {formatPrice(d.startingPriceCents)}</p>}
            {d.limitedAvailability && <p className="mt-2 text-sm text-ink-faint">Subject to availability</p>}
            <div className="mt-auto pt-5">
              <ButtonLink to={tourRequestLink(d)} size="sm">
                Request this tour
              </ButtonLink>
            </div>
          </article>
        ))}
      </div>
    </Section>
  )
}

const reasons = [
  { icon: ShieldCheck, title: 'Private, never shared', text: 'The vehicle is yours — no extra stops for strangers.' },
  { icon: Luggage, title: 'Room for your bags', text: 'SUVs and family vans chosen for your group and luggage.' },
  { icon: Baby, title: 'Family-friendly', text: 'Tell us about the kids and we’ll plan seating around them.' },
  { icon: Clock, title: 'Airport-ready', text: 'Share your flight number and we plan around your arrival.' },
  { icon: MapPinned, title: 'Local to New Jersey', text: `Based in ${site.city} and at home on the Turnpike, the tunnels and the city streets.` },
  { icon: MessageCircle, title: 'Easy to reach', text: 'Book online, on WhatsApp or by phone — whatever suits you.' },
]

const steps = [
  { title: 'Send your request', text: 'Online, on WhatsApp or by phone. It takes a couple of minutes.' },
  { title: 'We confirm the details', text: 'We check availability and reply with your fare and pickup plan.' },
  { title: 'Enjoy the ride', text: 'Your driver meets you at the agreed time and place.' },
]

function WhyAndHow() {
  return (
    <Section tone="pavement" labelledBy="why-title">
      <div className="grid gap-14 lg:grid-cols-2 lg:gap-20">
        <div>
          <h2 id="why-title" className="text-3xl sm:text-4xl">
            Why ride with gojerzy?
          </h2>
          <ul className="mt-8 grid gap-x-8 gap-y-7 sm:grid-cols-2">
            {reasons.map(({ icon: Icon, title, text }) => (
              <li key={title}>
                <Icon className="h-6 w-6 text-sky-700" aria-hidden="true" />
                <h3 className="mt-3 text-lg">{title}</h3>
                <p className="mt-1 text-ink-soft">{text}</p>
              </li>
            ))}
          </ul>
        </div>
        <div>
          <h2 className="text-3xl sm:text-4xl">How booking works</h2>
          <ol className="relative mt-8">
            {steps.map((s, i) => (
              <li key={s.title} className="relative flex gap-5 pb-10 last:pb-0">
                {i < steps.length - 1 && (
                  <span aria-hidden="true" className="absolute left-[1.15rem] top-11 bottom-1 border-l-[2.5px] border-dotted border-navy-600/40" />
                )}
                <span
                  aria-hidden="true"
                  className={cn(
                    'grid h-10 w-10 shrink-0 place-items-center rounded-full text-lg font-black',
                    i === steps.length - 1 ? 'bg-sunset-500 text-navy-950' : 'bg-navy-900 text-white',
                  )}
                >
                  {i + 1}
                </span>
                <div className="pt-1.5">
                  <h3 className="text-xl">{s.title}</h3>
                  <p className="mt-1 text-ink-soft">{s.text}</p>
                </div>
              </li>
            ))}
          </ol>
          <div className="mt-10 rounded-[var(--radius-card)] bg-white p-5 ring-1 ring-line">
            <p className="flex gap-3 text-ink-soft">
              <BadgeCheck className="mt-0.5 h-5 w-5 shrink-0 text-success" aria-hidden="true" />
              <span>Sending a request doesn’t commit you to anything — your ride is booked once we confirm it with you.</span>
            </p>
          </div>
        </div>
      </div>
    </Section>
  )
}

function VehicleShowcase() {
  return (
    <Section tone="navy" labelledBy="vehicles-title" className="relative overflow-hidden">
      <SectionHeading
        id="vehicles-title"
        light
        title="Room for everyone"
        intro="Choose an SUV or a family van when you book. The exact vehicle is confirmed with your booking."
      />
      <div className="grid gap-6 md:grid-cols-2">
        {vehicles.map((v) => (
          <article key={v.id} className="flex flex-col rounded-[var(--radius-media)] bg-navy-800/70 p-6 ring-1 ring-white/10 sm:p-8">
            {v.photo ? (
              <SmartImage photo={{ src: v.photo, alt: v.name }} aspect={16 / 9} className="aspect-[16/9] rounded-xl" />
            ) : (
              <div className="grid aspect-[16/8] place-items-center rounded-xl bg-gradient-to-b from-navy-700/60 to-navy-900/20">
                <VehicleArt type={v.id} className="w-[82%]" />
              </div>
            )}
            <h3 className="mt-6 text-2xl text-white">{v.name}</h3>
            <p className="mt-2 text-sky-100/85">{v.description}</p>
            <ul className="mt-4 flex flex-wrap gap-2">
              {v.goodFor.map((g) => (
                <li key={g} className="rounded-full bg-white/10 px-3 py-1 text-sm font-semibold text-sky-100">
                  {g}
                </li>
              ))}
            </ul>
            <p className="mt-5 text-sm text-sky-100/70">
              {v.seats || v.bags
                ? [v.seats && `Up to ${v.seats} passengers`, v.bags && `about ${v.bags} large bags`].filter(Boolean).join(', ')
                : 'Seats and luggage space are confirmed for your group when you book.'}
            </p>
            <div className="mt-auto pt-6">
              <ButtonLink to={`/book?vehicle=${v.id}`} variant="outline-light" size="sm">
                {v.id === 'suv' ? 'Request an SUV' : `Request a ${v.name.toLowerCase()}`}
              </ButtonLink>
            </div>
          </article>
        ))}
      </div>
    </Section>
  )
}

function Testimonials() {
  if (testimonials.length === 0) {
    if (!site.googleReviewsUrl) return null
    return (
      <div className="container-page py-10 text-center">
        <a href={site.googleReviewsUrl} target="_blank" rel="noopener noreferrer" className="font-bold text-navy-900 underline decoration-2 underline-offset-4">
          Read what riders say on Google
        </a>
      </div>
    )
  }
  return (
    <Section labelledBy="reviews-title">
      <SectionHeading id="reviews-title" title="What riders say" />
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

function ClosingCta() {
  return (
    <section aria-labelledby="cta-title" className="relative overflow-hidden bg-sunset-500 text-navy-950">
      <RouteBanner
        pin="#0E2240"
        pinDot="#ffffff"
        className="pointer-events-none absolute bottom-6 right-6 hidden w-[34rem] text-navy-900/40 md:block lg:right-[6%]"
      />
      <div className="container-page relative py-16 sm:py-20">
        <h2 id="cta-title" className="max-w-xl text-4xl text-navy-950 sm:text-5xl">
          Your journey. Your way.
        </h2>
        <p className="mt-4 max-w-lg text-lg text-navy-900/85">Tell us where and when — we’ll confirm your ride and take it from there.</p>
        <div className="mt-8 flex flex-wrap gap-3">
          <ButtonLink to="/book" size="lg" variant="secondary">
            Book your ride
          </ButtonLink>
          <ContactButtons size="lg" callVariant="outline" className="contents" />
        </div>
      </div>
    </section>
  )
}
