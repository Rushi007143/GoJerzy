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
    description: 'Private rides, airport transfers and sightseeing tours across New Jersey, New York City and nearby destinations, in SUVs and family vans.',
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
      title: 'gojerzy | New Jersey Car Service, Airport Transfers & Private Tours',
      description:
        'Private SUV and family van rides across New Jersey and New York: Newark, JFK and LaGuardia airport transfers, intercity trips and custom NYC sightseeing tours. Request your ride online.',
      image: hero,
      jsonLd: [localBusinessJsonLd(cfg)],
      priority: 1,
    },
    {
      path: '/services',
      title: `Our Services — Airport, Local, Intercity & Family Rides | ${BRAND}`,
      description:
        'Airport transfers, local rides, intercity trips, family and group transportation, hourly hire and event rides across New Jersey and New York City.',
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
      title: `Private Tours — NYC Sightseeing & New Jersey Day Trips | ${BRAND}`,
      description:
        'Private sightseeing tours of New York City and New Jersey — Manhattan, the Statue of Liberty, Central Park, Princeton, Atlantic City — plus day trips to Philadelphia, Washington, DC and Niagara Falls.',
      image: ogImage(photos.statueOfLiberty.src),
      jsonLd: [
        breadcrumbs(cfg, [
          { name: 'Home', path: '/' },
          { name: 'Tours', path: '/tours' },
        ]),
      ],
      priority: 0.9,
    },
    {
      path: '/book',
      title: `Book Your Ride | ${BRAND}`,
      description:
        'Request a private ride, airport transfer or tour in New Jersey and New York. Send your request online, on WhatsApp or by phone — we confirm availability and fare.',
      image: hero,
      jsonLd: [],
      priority: 0.9,
    },
    {
      path: '/about',
      title: `About Us | ${BRAND}`,
      description: `${BRAND} is a private ride and tour service based in ${cfg.city}, ${cfg.region}, focused on comfortable, personal travel for families, visitors and business travelers.`,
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
      description: 'Answers about airport pickups, flight delays, luggage, family travel, booking changes, payment and private tours with gojerzy.',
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
  return services.map((s) => ({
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
  return destinations.map((d) => ({
    path: `/tours/${d.slug}`,
    title: `${d.name} Private Tour from New Jersey | ${BRAND}`,
    description: `${d.summary} Private transportation from New Jersey and NYC — suggested ${d.suggestedDuration.toLowerCase()}. Request a custom ${d.name} tour.`,
    image: ogImage(d.photo.src),
    jsonLd: [
      {
        '@context': 'https://schema.org',
        '@type': 'TouristTrip',
        name: `${d.name} private tour`,
        description: d.summary,
        touristType: ['Families', 'Visitors', 'Groups'],
        provider: { '@id': `${cfg.url}/#business` },
        itinerary: { '@type': 'Place', name: d.name },
      },
      breadcrumbs(cfg, [
        { name: 'Home', path: '/' },
        { name: 'Tours', path: '/tours' },
        { name: regionLabels[d.region], path: '/tours' },
        { name: d.name, path: `/tours/${d.slug}` },
      ]),
    ],
    priority: 0.7,
  }))
}

export function allPages(cfg: SiteConfig): PageMeta[] {
  return [...staticPages(cfg), ...servicePages(cfg), ...airportPages(cfg), ...destinationPages(cfg)]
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
