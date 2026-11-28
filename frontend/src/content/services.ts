import type { BookingType } from '../lib/booking'
import { photos, type Photo } from './images'

export type ServiceIcon = 'plane' | 'car' | 'route' | 'users' | 'compass' | 'briefcase'

export interface Service {
  slug: string
  name: string
  icon: ServiceIcon
  photo: Photo
  bookingType: BookingType
  /** Services that now have their own dedicated page; /services/<slug> redirects there. */
  redirectTo?: string
  summary: string
  intro: string[]
  covers: { title: string; text: string }[]
  goodToKnow: string[]
  seo: { title: string; description: string }
}

export const services: Service[] = [
  {
    slug: 'airport-transfers',
    name: 'Airport transfers',
    icon: 'plane',
    photo: photos.airport,
    bookingType: 'airport_transfer',
    summary: 'Private rides to and from Newark (EWR), JFK, LaGuardia and Philadelphia airports.',
    intro: [
      'Start and end your trip without the taxi line. We pick you up from home, a hotel or the office and take you straight to your terminal — or meet you after you land and get you home.',
      'Share your flight number when you book so we can plan the pickup around your arrival.',
    ],
    covers: [
      { title: 'Newark Liberty (EWR)', text: 'The closest major airport to Jersey City, Hoboken and most of North Jersey.' },
      { title: 'JFK International', text: 'Rides between New Jersey or Manhattan and JFK in Queens.' },
      { title: 'LaGuardia (LGA)', text: 'Transfers to and from LaGuardia for domestic flights.' },
      { title: 'Philadelphia (PHL)', text: 'Longer airport runs to PHL, subject to availability.' },
    ],
    goodToKnow: [
      'Include your airline, flight number and terminal with your request.',
      'Tell us how many bags you are bringing so we can confirm there is room in the SUV.',
      'Your ride is confirmed once we reply with the pickup details and fare. We don’t track flights automatically — tell us about any delay.',
      'Arriving for a holiday? Ask about sightseeing straight after pickup, when the schedule allows.',
    ],
    seo: {
      title: 'Airport Transfers in NJ & NYC — Newark, JFK, LaGuardia | gojerzy',
      description:
        'Private SUV airport transfers from New Jersey and New York to Newark (EWR), JFK, LaGuardia and Philadelphia airports, with optional sightseeing after pickup.',
    },
  },
  {
    slug: 'local-rides',
    name: 'Local rides',
    icon: 'car',
    photo: photos.midtownCabs,
    bookingType: 'local_ride',
    redirectTo: '/local-rides',
    summary: 'Private rides around New Jersey and New York City, from homes and hotels.',
    intro: [
      'Need to get across town, to a dinner reservation or to an appointment? Book a private ride around Hudson County, North and Central Jersey or New York City.',
      'We pick up from homes, apartments, hotels and offices, and the ride is yours alone — no shared stops.',
    ],
    covers: [
      { title: 'New Jersey rides', text: 'Jersey City, Hoboken, Newark, Elizabeth, Edison, Woodbridge, Princeton and nearby towns.' },
      { title: 'New York City rides', text: 'Manhattan, Brooklyn, Queens and the Bronx.' },
      { title: 'Hotel and residential pickups', text: 'Door-to-door from where you are staying.' },
    ],
    goodToKnow: ['Book ahead for the best chance of the time you want.', 'Add any extra stops in the special instructions.'],
    seo: {
      title: 'New Jersey Car Service & Private Rides | gojerzy',
      description:
        'Book a private car service in New Jersey and New York City. Door-to-door rides from homes and hotels in Jersey City, Hoboken, Newark, Manhattan and more.',
    },
  },
  {
    slug: 'intercity-transportation',
    name: 'Point-to-point & intercity rides',
    icon: 'route',
    photo: photos.openRoad,
    bookingType: 'point_to_point',
    summary: 'New Jersey to New York, New York to Philadelphia, Connecticut and beyond.',
    intro: [
      'Skip the train transfers and the bus station. We drive you directly between cities, with your luggage in the back and stops when you need them.',
      'Popular routes include New Jersey to Manhattan, New York to Philadelphia and New Jersey to Connecticut. Longer journeys are planned case by case.',
    ],
    covers: [
      { title: 'New Jersey ↔ New York', text: 'Through the Holland or Lincoln Tunnel, or over the George Washington Bridge.' },
      { title: 'New York ↔ Philadelphia', text: 'Door to door, without changing trains.' },
      { title: 'New Jersey ↔ Connecticut', text: 'Stamford, New Haven and other Connecticut towns.' },
      { title: 'Custom long-distance trips', text: 'Washington, DC and other destinations, subject to availability.' },
    ],
    goodToKnow: ['Long-distance trips are subject to availability — send your request early.', 'Mention any planned stops so we can include them.'],
    seo: {
      title: 'Intercity Car Service: NJ to NYC, Philadelphia & Connecticut | gojerzy',
      description: 'Private point-to-point and intercity rides between New Jersey, New York City, Philadelphia and Connecticut in a private SUV, door to door.',
    },
  },
  {
    slug: 'family-group-transportation',
    name: 'Family trips',
    icon: 'users',
    photo: photos.luggage,
    bookingType: 'day_trip',
    summary: 'Day trips and rides for families in one private SUV, planned around kids and luggage.',
    intro: [
      'Traveling with kids or grandparents? Keep everyone together in one private SUV, with stops planned around naps, snacks and restrooms.',
      'Tell us how many adults, children and bags are coming and we confirm whether everything fits before you book.',
    ],
    covers: [
      { title: 'One private SUV', text: 'The same vehicle and driver-host for your whole trip.' },
      { title: 'Family day trips', text: 'Beaches, parks, city sights and family attractions at a family pace.' },
      { title: 'Luggage and strollers', text: 'Tell us what you’re bringing and we confirm the space.' },
    ],
    goodToKnow: [
      'Note children’s ages in the special instructions so we can discuss seating.',
      'We run a single SUV, so we can’t take groups larger than its confirmed seating.',
    ],
    seo: {
      title: 'Family Trips & Family Road Trips from New Jersey | gojerzy',
      description: 'Private family day trips and road trips from New Jersey in one SUV with a dedicated driver-host — planned around kids, stops and luggage.',
    },
  },
  {
    slug: 'private-travel',
    name: 'Private travel & tours',
    icon: 'compass',
    photo: photos.sunsetDrive,
    bookingType: 'day_trip',
    redirectTo: '/tours',
    summary: 'Custom itineraries, hourly bookings and full days with your own driver.',
    intro: [
      'Some days don’t fit a single A-to-B ride. Book the SUV and driver-host for a half day, a full day or several days, and go where you like.',
      'Tell us your rough plan and we will help shape it into an itinerary that works with traffic.',
    ],
    covers: [
      { title: 'Custom itineraries', text: 'Plan the stops yourself or ask us for suggestions.' },
      { title: 'Half and full days', text: 'Keep the SUV and driver-host for the day.' },
      { title: 'Multi-day road trips', text: 'Two-day, three-day and longer journeys, planned with rest stops.' },
    ],
    goodToKnow: ['Share your planned stops and timing in the booking form.'],
    seo: {
      title: 'Private SUV Tours & Private Driver in New Jersey | gojerzy',
      description: 'Private SUV tours and a private driver in New Jersey and New York: day trips, two- and three-day road trips and custom itineraries.',
    },
  },
  {
    slug: 'corporate-events',
    name: 'Business & special occasions',
    icon: 'briefcase',
    photo: photos.lowerManhattan,
    bookingType: 'point_to_point',
    summary: 'Business travel, private events and celebrations, planned around your schedule.',
    intro: [
      'Arrive at meetings ready to work, get guests to a private event on time, or make a special occasion feel special from the moment you leave home.',
      'We plan pickups and timings with you ahead of the day so nothing is left to chance.',
    ],
    covers: [
      { title: 'Business travel', text: 'Office, client and airport runs for professionals and visiting teams.' },
      { title: 'Private events', text: 'Transportation for parties, dinners and gatherings.' },
      { title: 'Special occasions', text: 'Anniversaries, birthdays and celebrations.' },
    ],
    goodToKnow: ['For events with several pickups, list every address in the special instructions.'],
    seo: {
      title: 'Corporate & Event Transportation in NJ and NYC | gojerzy',
      description:
        'Business travel and private event transportation in New Jersey and New York City. Reliable private rides for meetings, events and special occasions.',
    },
  },
]

export const getService = (slug: string) => services.find((s) => s.slug === slug)
