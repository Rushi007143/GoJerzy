import type { BookingType, DurationType } from '../lib/booking'

/**
 * Ready-made private travel experiences. These are starting points: every
 * stop is optional and the day is planned with the customer. Suggested
 * times are visit-length suggestions only — not opening hours or schedules.
 *
 * The owner can edit, hide or replace each experience in Admin → Experiences;
 * saved changes override what is written here (matched by slug).
 */
export interface ExperienceStop {
  name: string
  destinationSlug?: string | null
  /** Suggested time to spend there. */
  durationMinutes?: number | null
  note?: string | null
  optional?: boolean
  /** Reached on foot from the drop-off point. */
  walking?: boolean
  /** Needs a separately booked ticket (e.g. ferry, observatory, museum). */
  ticketed?: boolean
  /** Best reached by ferry, subway or other transit. */
  transit?: boolean
}

export interface ExperienceDay {
  title: string
  summary?: string | null
  stops: ExperienceStop[]
}

export interface Experience {
  slug: string
  name: string
  /** "Full day", "2 days", "3 days or more"… */
  lengthLabel: string
  bookingType: BookingType
  durationType?: DurationType
  minDays: number
  maxDays: number
  summary: string
  description: string[]
  /** Destination slug whose photo represents the experience. */
  photoFrom: string
  photoUrl?: string | null
  photoAlt?: string | null
  days: ExperienceDay[]
  goodToKnow: string[]
  featured?: boolean
  startingPriceCents: number | null
}

const TICKETS = 'Attraction tickets, ferries, parking, tolls and meals are not part of the ride unless your quote says so.'

export const experiences: Experience[] = [
  {
    slug: 'new-jersey-discovery',
    name: 'New Jersey Discovery',
    lengthLabel: 'Full day',
    bookingType: 'day_trip',
    durationType: 'full_day',
    minDays: 1,
    maxDays: 1,
    summary: 'The Hudson waterfront from Liberty State Park to Weehawken — Statue of Liberty views and the Manhattan skyline from the Jersey side.',
    description: [
      'A relaxed day along the New Jersey side of the Hudson, where the views of Lower Manhattan and the Statue of Liberty are some of the best around — without Manhattan traffic.',
      'Choose the stops you like. We keep the order geographic, from Liberty State Park in the south to the Weehawken bluffs in the north.',
    ],
    photoFrom: 'liberty-state-park',
    days: [
      {
        title: 'The Hudson waterfront',
        stops: [
          {
            name: 'Liberty State Park',
            destinationSlug: 'liberty-state-park',
            durationMinutes: 75,
            note: 'Statue of Liberty and Ellis Island views from the waterfront walkway.',
          },
          { name: 'Jersey City waterfront & Exchange Place', destinationSlug: 'jersey-city-waterfront', durationMinutes: 60, walking: true },
          { name: 'Lunch in Jersey City or Hoboken', durationMinutes: 60, optional: true },
          { name: 'Hoboken waterfront & Sinatra Park', destinationSlug: 'hoboken', durationMinutes: 60, walking: true },
          { name: 'Weehawken waterfront & skyline viewpoints', destinationSlug: 'weehawken', durationMinutes: 45 },
        ],
      },
    ],
    goodToKnow: [
      'Most viewpoints are a short walk from where we stop.',
      'Sunset at the Weehawken bluffs is a popular finish — tell us if you’d like to time it.',
      TICKETS,
    ],
    featured: true,
    startingPriceCents: null,
  },
  {
    slug: 'new-york-city-classic',
    name: 'New York City Classic',
    lengthLabel: 'Full day',
    bookingType: 'day_trip',
    durationType: 'full_day',
    minDays: 1,
    maxDays: 1,
    summary: 'Times Square, Rockefeller Center, Central Park, the High Line, the World Trade Center area, the Brooklyn Bridge and DUMBO — in a sensible order.',
    description: [
      'The Manhattan highlights, arranged geographically from Midtown down to Lower Manhattan and across to Brooklyn, so less of your day is spent in traffic.',
      'Manhattan is best explored partly on foot. We drop you at each area and meet you at an agreed pickup point; some stops are easier by subway or on foot, and we’ll tell you which.',
    ],
    photoFrom: 'manhattan',
    days: [
      {
        title: 'Midtown to Brooklyn',
        stops: [
          { name: 'Times Square', destinationSlug: 'times-square', durationMinutes: 30, walking: true },
          {
            name: 'Rockefeller Center & Fifth Avenue',
            destinationSlug: 'rockefeller-center',
            durationMinutes: 60,
            walking: true,
            note: 'Observation deck tickets are separate.',
          },
          { name: 'Central Park & Columbus Circle', destinationSlug: 'central-park', durationMinutes: 75, walking: true },
          { name: 'Lunch', durationMinutes: 60 },
          { name: 'Hudson Yards & the High Line', destinationSlug: 'high-line-hudson-yards', durationMinutes: 60, walking: true },
          {
            name: 'One World Trade Center area',
            destinationSlug: 'one-world-trade-center',
            durationMinutes: 60,
            walking: true,
            ticketed: true,
            note: 'The observatory needs a separate ticket.',
          },
          {
            name: 'Brooklyn Bridge',
            destinationSlug: 'brooklyn-bridge',
            durationMinutes: 45,
            walking: true,
            note: 'Walk across and we meet you on the Brooklyn side.',
          },
          { name: 'DUMBO', destinationSlug: 'dumbo', durationMinutes: 45, walking: true },
        ],
      },
    ],
    goodToKnow: [
      'Parking in Manhattan is limited — we use drop-off and pickup points and keep in touch by phone.',
      'This is a full list; most guests pick five or six stops. We don’t guarantee every stop fits in one day.',
      TICKETS,
    ],
    featured: true,
    startingPriceCents: null,
  },
  {
    slug: 'nyc-and-new-jersey-2-days',
    name: 'NYC & New Jersey Experience',
    lengthLabel: '2 days',
    bookingType: 'two_day',
    minDays: 2,
    maxDays: 2,
    summary: 'Day one on the New Jersey waterfront, day two in Manhattan and Brooklyn — the skyline from both sides of the river.',
    description: [
      'Two unhurried days: the New Jersey waterfront and skyline viewpoints first, then the Manhattan classics and a walk over the Brooklyn Bridge.',
      'Ideal if you are staying in Jersey City, Hoboken or Manhattan. Each day starts and ends at your hotel.',
    ],
    photoFrom: 'jersey-city-waterfront',
    days: [
      {
        title: 'New Jersey waterfront',
        stops: [
          { name: 'Liberty State Park', destinationSlug: 'liberty-state-park', durationMinutes: 75 },
          { name: 'Jersey City waterfront', destinationSlug: 'jersey-city-waterfront', durationMinutes: 60, walking: true },
          { name: 'Lunch', durationMinutes: 60 },
          { name: 'Hoboken', destinationSlug: 'hoboken', durationMinutes: 75, walking: true },
          { name: 'Weehawken & Manhattan skyline viewpoints', destinationSlug: 'weehawken', durationMinutes: 45 },
        ],
      },
      {
        title: 'Manhattan & Brooklyn',
        stops: [
          { name: 'Central Park', destinationSlug: 'central-park', durationMinutes: 90, walking: true },
          { name: 'Times Square', destinationSlug: 'times-square', durationMinutes: 30, walking: true },
          { name: 'Rockefeller Center', destinationSlug: 'rockefeller-center', durationMinutes: 45, walking: true },
          { name: 'Lunch', durationMinutes: 60 },
          { name: 'Brooklyn Bridge & DUMBO', destinationSlug: 'dumbo', durationMinutes: 90, walking: true, note: 'If traffic and timing permit.' },
        ],
      },
    ],
    goodToKnow: ['The driver-host has rest time between the two days.', 'Hotel accommodation is arranged by you unless agreed otherwise.', TICKETS],
    featured: true,
    startingPriceCents: null,
  },
  {
    slug: 'philadelphia-getaway',
    name: 'Philadelphia Getaway',
    lengthLabel: '1 or 2 days',
    bookingType: 'day_trip',
    durationType: 'full_day',
    minDays: 1,
    maxDays: 2,
    summary: 'Independence Hall, the Liberty Bell, Reading Terminal Market and the Rocky Steps — as a full day or a relaxed two days.',
    description: [
      'Philadelphia packs America’s founding history into a few walkable blocks. A full day covers the essentials; two days lets you slow down, add museums and stay overnight.',
      'Independence Hall can require timed-entry tickets — check the National Park Service website, tell us your entry time and we’ll plan the drive around it.',
    ],
    photoFrom: 'philadelphia',
    days: [
      {
        title: 'Historic Philadelphia',
        stops: [
          {
            name: 'Independence National Historical Park',
            destinationSlug: 'philadelphia',
            durationMinutes: 150,
            walking: true,
            ticketed: true,
            note: 'Independence Hall and the Liberty Bell.',
          },
          { name: 'Reading Terminal Market (lunch)', durationMinutes: 75 },
          { name: 'Philadelphia Museum of Art & the Rocky Steps', durationMinutes: 75, ticketed: true, note: 'The steps are free; the museum is ticketed.' },
          { name: 'Delaware River waterfront', durationMinutes: 45, optional: true },
        ],
      },
    ],
    goodToKnow: ['For two days, we plan a relaxed schedule with an overnight stay that you book.', TICKETS],
    startingPriceCents: null,
  },
  {
    slug: 'new-jersey-coastal-experience',
    name: 'New Jersey Coastal Experience',
    lengthLabel: '2 days',
    bookingType: 'two_day',
    minDays: 2,
    maxDays: 2,
    summary: 'Asbury Park, Ocean Grove and Point Pleasant on day one; Atlantic City and Victorian Cape May on day two.',
    description: [
      'A road trip down the Jersey Shore — boardwalks, beach towns and Cape May’s Victorian streets.',
      'We adapt the plan to the season and daylight: beaches and boardwalks are liveliest in summer, while spring and autumn are quieter and great for walking.',
    ],
    photoFrom: 'cape-may',
    days: [
      {
        title: 'The northern shore',
        stops: [
          { name: 'Asbury Park boardwalk', destinationSlug: 'asbury-park', durationMinutes: 90, walking: true },
          { name: 'Ocean Grove', durationMinutes: 45, walking: true },
          { name: 'Lunch', durationMinutes: 60 },
          { name: 'Point Pleasant Beach', destinationSlug: 'point-pleasant-beach', durationMinutes: 90 },
        ],
      },
      {
        title: 'Atlantic City & Cape May',
        stops: [
          { name: 'Atlantic City boardwalk', destinationSlug: 'atlantic-city', durationMinutes: 90, walking: true },
          { name: 'Lunch', durationMinutes: 60 },
          { name: 'Cape May — Victorian district', destinationSlug: 'cape-may', durationMinutes: 120, walking: true },
          { name: 'Cape May beach & coastal viewpoints', destinationSlug: 'cape-may', durationMinutes: 45, optional: true },
        ],
      },
    ],
    goodToKnow: [
      'Overnight on the shore is the usual plan; you choose and book the hotel.',
      'Some shore towns charge for beach access in summer — check the town’s website.',
      TICKETS,
    ],
    startingPriceCents: null,
  },
  {
    slug: 'hudson-valley-escape',
    name: 'Hudson Valley Escape',
    lengthLabel: '2 days',
    bookingType: 'two_day',
    minDays: 2,
    maxDays: 2,
    summary: 'Beacon’s art and main street, Cold Spring’s riverside village and the Hudson Highlands’ viewpoints.',
    description: [
      'River towns, antique shops, galleries and some of the best scenery within easy reach of the city. Autumn foliage is the classic season, but every season works.',
      'Hikers can add a trail in the Hudson Highlands; everyone else can enjoy the river views from town.',
    ],
    photoFrom: 'hudson-valley',
    days: [
      {
        title: 'Beacon',
        stops: [
          { name: 'Scenic drive up the Hudson', durationMinutes: 30, optional: true },
          { name: 'Beacon Main Street', destinationSlug: 'beacon', durationMinutes: 120, walking: true },
          { name: 'Dia Beacon', destinationSlug: 'beacon', durationMinutes: 120, ticketed: true, optional: true },
        ],
      },
      {
        title: 'Cold Spring & the Highlands',
        stops: [
          { name: 'Cold Spring village & riverfront', destinationSlug: 'cold-spring', durationMinutes: 120, walking: true },
          { name: 'Lunch', durationMinutes: 60 },
          { name: 'Hudson River viewpoints', destinationSlug: 'hudson-valley', durationMinutes: 60 },
        ],
      },
    ],
    goodToKnow: ['Weekend trains and fall weekends make the towns busy — weekdays are calmer.', TICKETS],
    startingPriceCents: null,
  },
  {
    slug: 'poconos-mountain-getaway',
    name: 'Poconos Mountain Getaway',
    lengthLabel: '2 or 3 days',
    bookingType: 'two_day',
    minDays: 2,
    maxDays: 3,
    summary: 'Mountain scenery, waterfalls, lakes and scenic drives in Pennsylvania’s Pocono Mountains.',
    description: [
      'Forests, waterfalls and lakes a comfortable drive from northern New Jersey. Summer is for lakes and hiking, autumn for foliage, winter for snow sports.',
      'The plan changes a lot by season, so tell us what you’d like to do and we’ll suggest the best stops.',
    ],
    photoFrom: 'poconos',
    days: [
      {
        title: 'Into the mountains',
        stops: [
          { name: 'Delaware Water Gap viewpoints', destinationSlug: 'delaware-water-gap', durationMinutes: 60 },
          { name: 'Waterfall walk', destinationSlug: 'poconos', durationMinutes: 90, note: 'Choice of falls depends on season and trail conditions.' },
          { name: 'Lunch', durationMinutes: 60 },
        ],
      },
      {
        title: 'Lakes & scenic routes',
        stops: [
          { name: 'Lake visit', destinationSlug: 'poconos', durationMinutes: 120 },
          { name: 'Scenic drive & photo stops', destinationSlug: 'poconos', durationMinutes: 90 },
        ],
      },
    ],
    goodToKnow: ['Add a third day for a slower pace or seasonal activities.', 'You book accommodation; we’ll plan the driving around it.', TICKETS],
    startingPriceCents: null,
  },
  {
    slug: 'washington-dc-experience',
    name: 'Washington DC Experience',
    lengthLabel: '2 or 3 days',
    bookingType: 'two_day',
    minDays: 2,
    maxDays: 3,
    summary: 'The National Mall, Lincoln Memorial, Washington Monument, the Capitol area and the Smithsonian museums.',
    description: [
      'The capital’s monuments and museums at a comfortable pace, with the long drive split sensibly and time on the Mall on foot.',
      'Some museums use timed-entry passes at busy times — check each museum’s website before you travel and we’ll plan the day around your bookings.',
    ],
    photoFrom: 'washington-dc',
    days: [
      {
        title: 'Drive south & the Mall at dusk',
        stops: [
          { name: 'Drive to Washington, DC with rest stops', durationMinutes: 30, note: 'Rest stops along the way.' },
          { name: 'Lincoln Memorial', destinationSlug: 'washington-dc', durationMinutes: 45, walking: true },
          { name: 'Washington Monument & the Mall', destinationSlug: 'washington-dc', durationMinutes: 60, walking: true },
        ],
      },
      {
        title: 'Museums & the Capitol',
        stops: [
          { name: 'Smithsonian museums', destinationSlug: 'washington-dc', durationMinutes: 180, walking: true },
          { name: 'Lunch', durationMinutes: 60 },
          { name: 'Capitol area', destinationSlug: 'washington-dc', durationMinutes: 60, walking: true },
          { name: 'White House exterior viewpoints', destinationSlug: 'washington-dc', durationMinutes: 30, walking: true },
        ],
      },
    ],
    goodToKnow: ['Choose three days to avoid a long drive on the last sightseeing day.', 'Downtown DC parking is limited; we use drop-off points.', TICKETS],
    startingPriceCents: null,
  },
  {
    slug: 'niagara-falls-road-trip',
    name: 'Niagara Falls Road Trip',
    lengthLabel: '3 days or more',
    bookingType: 'three_day',
    minDays: 3,
    maxDays: 5,
    summary: 'A long-distance road trip: drive north with rest stops, a full day at the Falls, then return or keep exploring.',
    description: [
      'Niagara Falls is a long drive from New Jersey, so we plan it as at least three days: one to travel, one at the Falls, one to return or continue.',
      'We plan driving hours, rest breaks and overnight stays around safety and comfort — we don’t offer it as a quick two-day return trip.',
    ],
    photoFrom: 'niagara-falls',
    days: [
      { title: 'Travel north', stops: [{ name: 'Drive toward the Niagara region with rest stops', durationMinutes: 30 }] },
      {
        title: 'Niagara Falls',
        stops: [
          { name: 'Niagara Falls State Park', destinationSlug: 'niagara-falls', durationMinutes: 180, walking: true },
          { name: 'Boat tour or other attractions', durationMinutes: 90, ticketed: true, optional: true },
          { name: 'Evening illuminations', durationMinutes: 45, optional: true },
        ],
      },
      { title: 'Return or keep exploring', stops: [{ name: 'Return journey, or extra sightseeing if agreed', durationMinutes: 30 }] },
    ],
    goodToKnow: [
      'Crossing to the Canadian side needs a valid passport and the right entry documents for every traveler.',
      'You book your own accommodation; the driver-host’s overnight arrangements are discussed with you and shown in your quote.',
      TICKETS,
    ],
    featured: true,
    startingPriceCents: null,
  },
]

export const getExperience = (slug: string) => experiences.find((e) => e.slug === slug)
