/**
 * Single source of truth for page titles, descriptions, canonical URLs and
 * structured data. Used at runtime (usePageMeta) and at build time
 * (scripts/prerender-seo.ts writes these tags into static HTML per route so
 * search engines and link previews see them without running JavaScript).
 */
import type { SiteConfig } from '../config/site'
import { defaultPolicies } from '../config/policies'
import { airports } from '../content/airports'
import { destinations, regionLabels } from '../content/destinations'
import { experiences } from '../content/experiences'
import { faqs } from '../content/faqs'
import { photos, photoUrl } from '../content/images'
import { services } from '../content/services'

export type JsonLd = Record<string, unknown>

export interface PageMeta {
  path: string
  title: string
  description: string
  image: string
  noindex?: boolean
  jsonLd: JsonLd[]
  priority?: number
}

const OG_ASPECT = 1200 / 630
const ogImage = (src: string) => photoUrl(src, 1200, OG_ASPECT)

export const canonicalUrl = (cfg: SiteConfig, path: string) => `${cfg.url}${path === '/' ? '/' : path}`

export function localBusinessJsonLd(cfg: SiteConfig): JsonLd {
  const ld: JsonLd = {
    '@context': 'https://schema.org',
    '@type': 'LocalBusiness',
    '@id': `${cfg.url}/#business`,
    name: cfg.name,
    slogan: cfg.tagline,
    url: `${cfg.url}/`,
    image: ogImage(photos.heroSkyline.src),
    description:
      'Local rides, private SUV tours, multi-day road trips and airport transfers from New Jersey, with one private SUV and a dedicated driver-host.',
    address: { '@type': 'PostalAddress', addressLocality: cfg.city, addressRegion: cfg.region, addressCountry: 'US' },
    areaServed: [
      { '@type': 'State', name: 'New Jersey' },
      { '@type': 'City', name: 'New York' },
      { '@type': 'City', name: 'Jersey City' },
      { '@type': 'City', name: 'Newark' },
      { '@type': 'City', name: 'Hoboken' },
    ],
  }
  if (cfg.phone) ld.telephone = cfg.phone
  if (cfg.email) ld.email = cfg.email
  const sameAs = [cfg.instagramUrl, cfg.facebookUrl].filter(Boolean)
  if (sameAs.length) ld.sameAs = sameAs
  return ld
}

const breadcrumbs = (cfg: SiteConfig, items: { name: string; path: string }[]): JsonLd => ({
  '@context': 'https://schema.org',
  '@type': 'BreadcrumbList',
  itemListElement: items.map((it, i) => ({ '@type': 'ListItem', position: i + 1, name: it.name, item: canonicalUrl(cfg, it.path) })),
})

const serviceLd = (cfg: SiteConfig, name: string, description: string, path: string, serviceType: string): JsonLd => ({
  '@context': 'https://schema.org',
  '@type': 'Service',
  name,
  serviceType,
  description,
  url: canonicalUrl(cfg, path),
  provider: { '@id': `${cfg.url}/#business` },
  areaServed: ['New Jersey', 'New York City'],
})

const BRAND = 'gojerzy'

function staticPages(cfg: SiteConfig): PageMeta[] {
  const hero = ogImage(photos.heroSkyline.src)
  return [
    {
      path: '/',
      title: 'gojerzy | Local Rides & Private SUV Tours in New Jersey',
      description:
        'Every ride, every adventure: affordable local rides in New Jersey, private SUV tours, NYC sightseeing, two- and three-day road trips and airport transfers — with your own driver-host.',
      image: hero,
      jsonLd: [localBusinessJsonLd(cfg)],
      priority: 1,
    },
    {
      path: '/services',
      title: `Services — Local Rides, Private Tours & Airport Transfers | ${BRAND}`,
      description:
        'Local rides, private travel and tours, airport transfers, point-to-point and intercity rides and family trips in one private SUV from New Jersey.',
      image: ogImage(photos.openRoad.src),
      jsonLd: [
        breadcrumbs(cfg, [
          { name: 'Home', path: '/' },
          { name: 'Services', path: '/services' },
        ]),
      ],
      priority: 0.9,
    },
    {
      path: '/tours',
      title: `Private SUV Tours from New Jersey — Day Trips & Road Trips | ${BRAND}`,
      description:
        'Private SUV tours with a driver-host: New Jersey day trips, private NYC tours from New Jersey, two-day and three-day road trips and custom multi-day journeys. Request a custom quote.',
      image: ogImage(photos.sunsetDrive.src),
      jsonLd: [
        breadcrumbs(cfg, [
          { name: 'Home', path: '/' },
          { name: 'Private travel & tours', path: '/tours' },
        ]),
      ],
      priority: 0.9,
    },
    {
      path: '/local-rides',
      title: `Local Rides in New Jersey — Private SUV Rides | ${BRAND}`,
      description:
        'Affordable private local rides in New Jersey: Jersey City, Hoboken, Newark and nearby towns. Shopping, appointments, stations and city-to-city rides by request. Request your fare.',
      image: ogImage(photos.jerseyCity.src),
      jsonLd: [
        serviceLd(cfg, 'Local rides', 'Private local rides and quick trips in a private SUV, by request.', '/local-rides', 'Local private transportation'),
        breadcrumbs(cfg, [
          { name: 'Home', path: '/' },
          { name: 'Local rides', path: '/local-rides' },
        ]),
      ],
      priority: 0.9,
    },
    {
      path: '/plan-your-trip',
      title: `Plan Your Trip — Personalized NJ & NY Itinerary | ${BRAND}`,
      description:
        'Build a personalized New York and New Jersey travel itinerary: choose destinations, days and pace, rearrange stops, see them on a map and send the plan for a custom quote.',
      image: ogImage(photos.openRoad.src),
      jsonLd: [
        breadcrumbs(cfg, [
          { name: 'Home', path: '/' },
          { name: 'Plan your trip', path: '/plan-your-trip' },
        ]),
      ],
      priority: 0.9,
    },
    {
      path: '/destinations',
      title: `Destination Guide — Day Trips from New Jersey | ${BRAND}`,
      description:
        'Where to go from New Jersey: NYC sights, the Jersey Shore, the Hudson Valley, the Poconos, Philadelphia, Washington DC and Niagara Falls — why to go, when to go and what to combine.',
      image: ogImage(photos.statueOfLiberty.src),
      jsonLd: [
        breadcrumbs(cfg, [
          { name: 'Home', path: '/' },
          { name: 'Destinations', path: '/destinations' },
        ]),
      ],
      priority: 0.8,
    },
    {
      path: '/book',
      title: `Book a Private SUV Experience | ${BRAND}`,
      description:
        'Request a private day trip, two- or three-day tour, custom multi-day journey, airport transfer or point-to-point ride. We confirm availability and your price before anything is booked.',
      image: hero,
      jsonLd: [],
      priority: 0.9,
    },
    {
      path: '/about',
      title: `About Us | ${BRAND}`,
      description: `${BRAND} is one private SUV and a dedicated driver-host based in ${cfg.city}, ${cfg.region} — local rides and personal travel experiences for families, visitors and locals.`,
      image: ogImage(photos.jerseyCity.src),
      jsonLd: [],
      priority: 0.6,
    },
    {
      path: '/contact',
      title: `Contact Us | ${BRAND}`,
      description: 'Get in touch with gojerzy by phone, WhatsApp, email or our contact form. Serving New Jersey, New York City and nearby destinations.',
      image: hero,
      jsonLd: [localBusinessJsonLd(cfg)],
      priority: 0.7,
    },
    {
      path: '/faq',
      title: `Frequently Asked Questions | ${BRAND}`,
      description: 'Answers about local rides, private trips, multi-day journeys, airport pickups, luggage, booking changes and payment with gojerzy.',
      image: hero,
      jsonLd: [
        {
          '@context': 'https://schema.org',
          '@type': 'FAQPage',
          mainEntity: faqs.map((f) => ({
            '@type': 'Question',
            name: f.question,
            acceptedAnswer: { '@type': 'Answer', text: f.answer(defaultPolicies) },
          })),
        },
      ],
      priority: 0.7,
    },
    {
      path: '/service-areas',
      title: `Service Areas — New Jersey & New York City | ${BRAND}`,
      description:
        'Where gojerzy drives: Jersey City, Hoboken, Newark, Elizabeth, Edison, Woodbridge, Princeton, Manhattan, Brooklyn, Queens, the Bronx and longer trips on request.',
      image: ogImage(photos.libertyStatePark.src),
      jsonLd: [],
      priority: 0.7,
    },
    {
      path: '/privacy',
      title: `Privacy Policy | ${BRAND}`,
      description: 'How gojerzy collects and uses the information you send through booking and contact forms.',
      image: hero,
      jsonLd: [],
      priority: 0.2,
    },
  ]
}

function servicePages(cfg: SiteConfig): PageMeta[] {
  // Services with their own dedicated page redirect there, so they are not separate pages.
  return services
    .filter((s) => !s.redirectTo)
    .map((s) => ({
      path: `/services/${s.slug}`,
      title: s.seo.title,
      description: s.seo.description,
      image: ogImage(s.photo.src),
      jsonLd: [
        serviceLd(cfg, s.name, s.summary, `/services/${s.slug}`, s.name),
        breadcrumbs(cfg, [
          { name: 'Home', path: '/' },
          { name: 'Services', path: '/services' },
          { name: s.name, path: `/services/${s.slug}` },
        ]),
      ],
      priority: 0.8,
    }))
}

function airportPages(cfg: SiteConfig): PageMeta[] {
  return airports.map((a) => ({
    path: `/airports/${a.slug}`,
    title: a.seo.title,
    description: a.seo.description,
    image: ogImage(photos.airport.src),
    jsonLd: [
      serviceLd(cfg, `${a.shortName} (${a.code}) transfers`, a.intro[0], `/airports/${a.slug}`, 'Airport transfer'),
      breadcrumbs(cfg, [
        { name: 'Home', path: '/' },
        { name: 'Airport transfers', path: '/services/airport-transfers' },
        { name: a.shortName, path: `/airports/${a.slug}` },
      ]),
    ],
    priority: 0.8,
  }))
}

function destinationPages(cfg: SiteConfig): PageMeta[] {
  return destinations.map((d) => {
    const place: JsonLd = {
      '@context': 'https://schema.org',
      '@type': 'TouristDestination',
      name: d.name,
      description: d.whyVisit || d.summary,
      ...(d.location ? { address: d.location } : {}),
      ...(d.lat !== null && d.lng !== null ? { geo: { '@type': 'GeoCoordinates', latitude: d.lat, longitude: d.lng } } : {}),
      ...(d.officialUrl ? { sameAs: d.officialUrl } : {}),
      ...(d.photo ? { image: ogImage(d.photo.src) } : {}),
    }
    return {
      path: `/tours/${d.slug}`,
      title: `${d.name} Private Trip from New Jersey | ${BRAND}`,
      description:
        `${d.summary} Why go, best time to visit and what to combine — plus a private SUV and driver-host from New Jersey. Suggested ${d.suggestedDuration.toLowerCase()}.`.slice(
          0,
          300,
        ),
      image: ogImage((d.photo ?? photos.openRoad).src),
      jsonLd: [
        place,
        {
          '@context': 'https://schema.org',
          '@type': 'TouristTrip',
          name: `${d.name} private trip`,
          description: d.summary,
          touristType: ['Families', 'Visitors', 'Couples', 'Friends'],
          provider: { '@id': `${cfg.url}/#business` },
          itinerary: { '@type': 'Place', name: d.name },
        },
        breadcrumbs(cfg, [
          { name: 'Home', path: '/' },
          { name: 'Destinations', path: '/destinations' },
          { name: regionLabels[d.region], path: `/destinations?region=${d.region}` },
          { name: d.name, path: `/tours/${d.slug}` },
        ]),
      ],
      priority: 0.7,
    }
  })
}

function experiencePages(cfg: SiteConfig): PageMeta[] {
  const bySlug = new Map(destinations.map((d) => [d.slug, d]))
  return experiences.map((e) => {
    const photo = bySlug.get(e.photoFrom)?.photo ?? photos.openRoad
    const stops = e.days.flatMap((d) => d.stops).filter((s) => s.destinationSlug)
    return {
      path: `/experiences/${e.slug}`,
      title: `${e.name}: Private ${e.minDays > 1 ? `${e.minDays}-Day` : 'Day'} Trip from NJ | ${BRAND}`,
      description: `${e.lengthLabel}. ${e.summary} A private SUV and driver-host, planned around you. Request a custom quote.`.slice(0, 300),
      image: ogImage(photo.src),
      jsonLd: [
        {
          '@context': 'https://schema.org',
          '@type': 'TouristTrip',
          name: e.name,
          description: e.summary,
          provider: { '@id': `${cfg.url}/#business` },
          itinerary: {
            '@type': 'ItemList',
            itemListElement: stops.map((s, i) => ({ '@type': 'ListItem', position: i + 1, item: { '@type': 'Place', name: s.name } })),
          },
        },
        breadcrumbs(cfg, [
          { name: 'Home', path: '/' },
          { name: 'Private travel & tours', path: '/tours' },
          { name: e.name, path: `/experiences/${e.slug}` },
        ]),
      ],
      priority: 0.8,
    }
  })
}

export function allPages(cfg: SiteConfig): PageMeta[] {
  return [...staticPages(cfg), ...servicePages(cfg), ...airportPages(cfg), ...destinationPages(cfg), ...experiencePages(cfg)]
}

export function getPageMeta(cfg: SiteConfig, path: string): PageMeta {
  const clean = path.length > 1 ? path.replace(/\/+$/, '') : path
  return (
    allPages(cfg).find((p) => p.path === clean) ?? {
      path: clean,
      title: `Page not found | ${BRAND}`,
      description: 'The page you are looking for does not exist.',
      image: ogImage(photos.heroSkyline.src),
      noindex: true,
      jsonLd: [],
    }
  )
}
