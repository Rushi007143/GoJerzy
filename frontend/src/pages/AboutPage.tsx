import { Baby, HeartHandshake, Map, Smile, Sofa } from 'lucide-react'
import { site } from '../config/site'
import { photos } from '../content/images'
import { CtaPanel } from '../components/ui/CtaPanel'
import { PageHero } from '../components/ui/PageHero'
import { Section } from '../components/ui/Section'
import { SmartImage } from '../components/ui/SmartImage'
import { usePageMeta } from '../hooks/usePageMeta'

const commitments = [
  {
    icon: Sofa,
    title: 'Comfortable transportation',
    text: 'One private SUV, one dedicated driver-host and a calm, unhurried ride — whether it’s a quick trip across town or a few days on the road.',
  },
  { icon: Map, title: 'Convenient travel', text: 'Door-to-door pickups, flexible timing and booking the way you prefer: online, WhatsApp or phone.' },
  { icon: HeartHandshake, title: 'Personalized experiences', text: 'Tours and itineraries shaped around what you want to see, not a fixed script.' },
  { icon: Baby, title: 'Family-friendly service', text: 'Kids, grandparents, strollers and suitcases — we confirm everything fits before you travel.' },
  {
    icon: Smile,
    title: 'Customer satisfaction',
    text: 'Clear communication before, during and after your ride. If something isn’t right, tell us and we’ll make it right.',
  },
]

export default function AboutPage() {
  usePageMeta()
  return (
    <>
      <PageHero
        photo={photos.jerseyCity}
        crumbs={[{ label: 'Home', to: '/' }, { label: 'About us' }]}
        title="Travel that feels personal"
        intro={`gojerzy is a private ride and tour service based in ${site.city}, ${site.region}.`}
      />
      <Section>
        <div className="grid items-center gap-12 lg:grid-cols-2 lg:gap-16">
          <div className="prose-gj text-lg">
            <h2 className="mb-5 text-3xl text-navy-900">Your journey. Your way.</h2>
            <p>
              Getting around New Jersey and New York should be the easy part of your trip. Trains need transfers, taxi lines are long, and rideshares don’t
              always have room for a family and their luggage.
            </p>
            <p>
              gojerzy was started to make that simpler: a private vehicle, a driver who knows the roads between the Jersey waterfront and the city, and plans
              built around you — an early flight out of Newark, a first look at Manhattan, or a long day out to Philadelphia.
            </p>
            <p>We’re a local business, and every ride is personal to us. We’d love to show you around.</p>
          </div>
          <SmartImage
            photo={photos.statueOfLiberty}
            aspect={4 / 3}
            sizes="(min-width: 1024px) 50vw, 100vw"
            className="aspect-[4/3] rounded-[var(--radius-media)]"
          />
        </div>
      </Section>
      <Section tone="pavement" labelledBy="commitments-title">
        <h2 id="commitments-title" className="max-w-2xl text-3xl sm:text-4xl">
          What we promise every rider
        </h2>
        <ul className="mt-10 grid gap-x-10 gap-y-10 md:grid-cols-2 lg:grid-cols-3">
          {commitments.map(({ icon: Icon, title, text }) => (
            <li key={title} className="border-t-[3px] border-navy-900 pt-5">
              <Icon className="h-6 w-6 text-sky-700" aria-hidden="true" />
              <h3 className="mt-3 text-xl">{title}</h3>
              <p className="mt-2 text-ink-soft">{text}</p>
            </li>
          ))}
        </ul>
      </Section>
      <div className="container-page py-16 sm:py-24">
        <CtaPanel title="Let’s plan your next ride" />
      </div>
    </>
  )
}
