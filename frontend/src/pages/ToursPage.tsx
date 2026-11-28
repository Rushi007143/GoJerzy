import { BedDouble, CalendarDays, CarFront, Check, Map, Plane, Route, Sun, X } from 'lucide-react'
import { Link, Navigate, useSearchParams } from 'react-router-dom'
import { photos } from '../content/images'
import { ContactButtons } from '../components/layout/ContactLinks'
import { ExperienceCard } from '../components/travel/ExperienceCard'
import { ButtonLink } from '../components/ui/Button'
import { DestinationCard } from '../components/ui/DestinationCard'
import { PageHero } from '../components/ui/PageHero'
import { Section, SectionHeading } from '../components/ui/Section'
import { useSiteSettings } from '../hooks/SiteSettings'
import { usePageMeta } from '../hooks/usePageMeta'
import { bookingTypes, primaryBookingTypes, type BookingType } from '../lib/booking'
import { formatPrice } from '../lib/tours'

const TYPE_ICON: Record<BookingType, typeof Sun> = {
  day_trip: Sun,
  two_day: CalendarDays,
  three_day: Route,
  multi_day: BedDouble,
  airport_transfer: Plane,
  point_to_point: CarFront,
  local_ride: CarFront,
  custom_itinerary: Map,
}

export default function ToursPage() {
  usePageMeta()
  const [params] = useSearchParams()
  const { experiences, destinations, pricing } = useSiteSettings()
  // The old /tours?region=… destination filter now lives on /destinations.
  const region = params.get('region')
  if (region) return <Navigate to={`/destinations?region=${encodeURIComponent(region)}`} replace />

  const prices = pricing.tours
  const priceFor: Partial<Record<BookingType, number | null>> = prices
    ? {
        day_trip: prices.fullDayCents ?? prices.halfDayCents,
        two_day: prices.twoDayCents,
        three_day: prices.threeDayCents,
        airport_transfer: prices.airportTransferFromCents,
        point_to_point: prices.pointToPointFromCents,
      }
    : {}
  const featuredDestinations = destinations.filter((d) => d.featured).slice(0, 6)

  return (
    <>
      <PageHero
        photo={photos.sunsetDrive}
        crumbs={[{ label: 'Home', to: '/' }, { label: 'Private travel & tours' }]}
        title="Private travel & tours"
        intro="Discover more. We plan. You explore. Your own SUV, a dedicated driver-host and a plan built around you — from a half day in the city to a road trip to Niagara Falls."
      >
        <div className="flex flex-wrap gap-3">
          <ButtonLink to="/plan-your-trip" size="lg">
            Plan Your Journey
          </ButtonLink>
          <ButtonLink to="/book" size="lg" variant="outline-light">
            Book a Private SUV Experience
          </ButtonLink>
        </div>
      </PageHero>

      <Section labelledBy="options-title">
        <SectionHeading
          id="options-title"
          title="Choose how you’d like to travel"
          intro="Every option is private — just you, your group and your driver-host."
        />
        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {primaryBookingTypes.map((t) => {
            const Icon = TYPE_ICON[t]
            const cents = priceFor[t]
            return (
              <li key={t}>
                <Link
                  to={`/book?type=${t}`}
                  className="group flex h-full flex-col rounded-[var(--radius-card)] p-6 ring-1 ring-line transition-shadow hover:shadow-card hover:ring-navy-600/40"
                >
                  <Icon className="h-7 w-7 text-sky-700" aria-hidden="true" />
                  <span className="mt-3 text-xl font-black group-hover:underline group-hover:underline-offset-4">{bookingTypes[t].label}</span>
                  <span className="mt-1 text-ink-soft">{bookingTypes[t].description}</span>
                  <span className="mt-auto pt-4 text-sm font-extrabold text-navy-900">{cents ? `From ${formatPrice(cents)}` : 'Request a Custom Quote'}</span>
                </Link>
              </li>
            )
          })}
        </ul>
      </Section>

      <Section tone="pavement" labelledBy="exp-title">
        <SectionHeading id="exp-title" title="Ready-made experiences" intro="Starting points you can book as they are or change stop by stop." />
        <ul className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {experiences.map((e) => (
            <li key={e.slug} className="flex">
              <ExperienceCard experience={e} headingLevel="h3" />
            </li>
          ))}
        </ul>
      </Section>

      <Section labelledBy="multi-title">
        <div className="grid gap-10 lg:grid-cols-2 lg:gap-16">
          <div>
            <h2 id="multi-title" className="text-3xl sm:text-4xl">
              How multi-day trips work
            </h2>
            <ul className="mt-6 space-y-3 text-ink-soft">
              <li>
                <strong className="text-navy-900">Vehicle and driver.</strong> The same SUV and driver-host stay with your trip from start to finish.
              </li>
              <li>
                <strong className="text-navy-900">Driver rest.</strong> We keep daily driving to reasonable hours with proper rest overnight. We don’t offer
                unlimited driving or round-the-clock availability.
              </li>
              <li>
                <strong className="text-navy-900">Overnight stays.</strong> Your driver’s overnight arrangements are agreed with you and shown in your quote.
                Your own accommodation is arranged by you unless we agree otherwise.
              </li>
              <li>
                <strong className="text-navy-900">Extra costs.</strong> Parking, tolls, attraction tickets and meals are listed separately in your quote.
              </li>
              <li>
                <strong className="text-navy-900">Pricing.</strong> Every trip is priced individually. A request isn’t a booking — your trip is confirmed once
                we agree the plan and the quote with you.
              </li>
            </ul>
          </div>
          <div className="rounded-[var(--radius-card)] bg-pavement p-6 sm:p-8">
            <h3 className="text-2xl">Request a Custom Quote</h3>
            <p className="mt-2 text-ink-soft">
              {pricing.customNote || prices?.customNote || 'Send us your plan and we’ll reply with a personalized quote that lists exactly what’s included.'}
            </p>
            {(pricing.inclusions.length > 0 || pricing.exclusions.length > 0) && (
              <div className="mt-5 grid gap-5 sm:grid-cols-2">
                {pricing.inclusions.length > 0 && (
                  <div>
                    <h4 className="font-extrabold">Usually included</h4>
                    <ul className="mt-2 space-y-1.5 text-sm">
                      {pricing.inclusions.map((x) => (
                        <li key={x} className="flex gap-2">
                          <Check className="mt-0.5 h-4 w-4 shrink-0 text-success" aria-hidden="true" /> {x}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
                {pricing.exclusions.length > 0 && (
                  <div>
                    <h4 className="font-extrabold">Not included</h4>
                    <ul className="mt-2 space-y-1.5 text-sm">
                      {pricing.exclusions.map((x) => (
                        <li key={x} className="flex gap-2">
                          <X className="mt-0.5 h-4 w-4 shrink-0 text-danger" aria-hidden="true" /> {x}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            )}
            <div className="mt-6 flex flex-wrap gap-3">
              <ButtonLink to="/plan-your-trip">Plan Your Journey</ButtonLink>
              <ContactButtons className="contents" whatsappText="Hello gojerzy! I’d like a quote for a private trip." />
            </div>
          </div>
        </div>
      </Section>

      {featuredDestinations.length > 0 && (
        <Section tone="pavement" labelledBy="dest-title">
          <SectionHeading
            id="dest-title"
            title="Popular destinations"
            action={
              <ButtonLink to="/destinations" variant="outline">
                Full destination guide
              </ButtonLink>
            }
          />
          <ul className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {featuredDestinations.map((d) => (
              <li key={d.slug} className="flex">
                <DestinationCard destination={d} />
              </li>
            ))}
          </ul>
        </Section>
      )}
    </>
  )
}
