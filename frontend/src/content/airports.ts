export interface Airport {
  slug: string
  code: string
  name: string
  shortName: string
  /** Short label for road-sign chips, shown after the code. */
  signLabel: string
  location: string
  intro: string[]
  /** Typical drive times — estimates only, traffic dependent. */
  driveTimes: { from: string; time: string }[]
  notes: string[]
  limitedAvailability?: boolean
  seo: { title: string; description: string }
}

export const airports: Airport[] = [
  {
    slug: 'newark-airport-ewr',
    code: 'EWR',
    signLabel: 'Newark',
    name: 'Newark Liberty International Airport',
    shortName: 'Newark Airport',
    location: 'Newark, NJ',
    intro: [
      'Newark Liberty is the closest major airport to Jersey City, Hoboken and most of North Jersey — and a convenient alternative to JFK for travelers heading into Manhattan.',
      'We run private rides between Newark Airport and homes, hotels and offices across New Jersey and New York City, including Newark Airport to NYC transfers.',
    ],
    driveTimes: [
      { from: 'Jersey City', time: 'about 20–35 min' },
      { from: 'Hoboken', time: 'about 25–40 min' },
      { from: 'Midtown Manhattan', time: 'about 35–60 min' },
      { from: 'Princeton', time: 'about 50–70 min' },
    ],
    notes: [
      'Newark has three terminals — A, B and C. Tell us yours, along with your airline and flight number.',
      'For arrivals we confirm the exact pickup point with you before the day of travel.',
    ],
    seo: {
      title: 'Newark Airport Car Service (EWR) — Rides to NJ & NYC | gojerzy',
      description:
        'Private Newark Airport car service: EWR pickups and drop-offs to Jersey City, Hoboken, Manhattan and all of New Jersey. SUVs and family vans. Request your ride online.',
    },
  },
  {
    slug: 'jfk-airport',
    code: 'JFK',
    signLabel: 'Kennedy',
    name: 'John F. Kennedy International Airport',
    shortName: 'JFK Airport',
    location: 'Queens, NY',
    intro: [
      'JFK is New York’s largest international gateway. Getting there from New Jersey by train usually means several transfers with luggage — a private ride takes you door to terminal.',
      'We drive New Jersey to JFK airport transfers and pick up arriving passengers for the trip back to New Jersey or Manhattan.',
    ],
    driveTimes: [
      { from: 'Jersey City', time: 'about 50–90 min' },
      { from: 'Newark', time: 'about 60–100 min' },
      { from: 'Midtown Manhattan', time: 'about 45–75 min' },
    ],
    notes: [
      'Traffic to JFK varies a lot by time of day — we plan your departure time with a buffer.',
      'Share your terminal number so we can head to the right departures or arrivals area.',
    ],
    seo: {
      title: 'New Jersey to JFK Airport Transfer — Private Car Service | gojerzy',
      description:
        'Private New Jersey to JFK airport transfers and JFK pickups to NJ and Manhattan. Spacious SUVs and family vans with room for luggage. Request your ride online.',
    },
  },
  {
    slug: 'laguardia-airport-lga',
    code: 'LGA',
    signLabel: 'LaGuardia',
    name: 'LaGuardia Airport',
    shortName: 'LaGuardia Airport',
    location: 'Queens, NY',
    intro: [
      'LaGuardia handles mostly domestic flights and sits closer to Manhattan than JFK. We drive between LaGuardia and New Jersey or anywhere in New York City.',
    ],
    driveTimes: [
      { from: 'Jersey City', time: 'about 40–75 min' },
      { from: 'Midtown Manhattan', time: 'about 25–45 min' },
    ],
    notes: ['Tell us your terminal and airline so we arrive at the right curb.'],
    seo: {
      title: 'LaGuardia Airport Car Service (LGA) from NJ & NYC | gojerzy',
      description:
        'Private car service to and from LaGuardia Airport (LGA) for New Jersey and New York City travelers. SUVs and family vans. Request your ride online.',
    },
  },
  {
    slug: 'philadelphia-airport-phl',
    code: 'PHL',
    signLabel: 'Philadelphia',
    name: 'Philadelphia International Airport',
    shortName: 'Philadelphia Airport',
    location: 'Philadelphia, PA',
    intro: ['Flying out of Philadelphia? We offer private rides from Central and North Jersey to Philadelphia International Airport, subject to availability.'],
    driveTimes: [
      { from: 'Princeton', time: 'about 1 hr–1 hr 15 min' },
      { from: 'Jersey City', time: 'about 1 hr 45 min–2 hrs 15 min' },
    ],
    notes: ['Philadelphia airport rides are subject to availability — please send your request early.'],
    limitedAvailability: true,
    seo: {
      title: 'Philadelphia Airport (PHL) Transfers from New Jersey | gojerzy',
      description:
        'Private rides from New Jersey to Philadelphia International Airport (PHL), subject to availability. Comfortable SUVs and family vans with luggage space.',
    },
  },
]

export const getAirport = (slug: string) => airports.find((a) => a.slug === slug)
