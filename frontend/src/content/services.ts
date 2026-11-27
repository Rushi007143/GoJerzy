import { photos, type Photo } from './images'

/** Service type values sent with booking requests (must match the API). */
export const serviceTypes = {
  airport: 'Airport transfer',
  local: 'Local ride',
  intercity: 'Intercity trip',
  family_group: 'Family or group ride',
  private_tour: 'Private tour',
  hourly: 'Hourly or full-day hire',
  corporate_event: 'Business or event ride',
} as const

export type ServiceType = keyof typeof serviceTypes

export type ServiceIcon = 'plane' | 'car' | 'route' | 'users' | 'compass' | 'briefcase'

export interface Service {
  slug: string
  name: string
  icon: ServiceIcon
  photo: Photo
  bookingType: ServiceType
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
    bookingType: 'airport',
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
      'Tell us how many bags you are bringing so we send a vehicle with room for them.',
      'Your ride is confirmed once we reply with the pickup details and fare.',
    ],
    seo: {
      title: 'Airport Transfers in NJ & NYC — Newark, JFK, LaGuardia | gojerzy',
      description:
        'Private airport transportation from New Jersey and New York to Newark (EWR), JFK, LaGuardia and Philadelphia airports. SUVs and family vans with room for luggage.',
    },
  },
  {
    slug: 'local-rides',
    name: 'Local rides',
    icon: 'car',
    photo: photos.midtownCabs,
    bookingType: 'local',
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
    name: 'Intercity trips',
    icon: 'route',
    photo: photos.openRoad,
    bookingType: 'intercity',
    summary: 'New Jersey to New York, New York to Philadelphia, Connecticut and beyond.',
    intro: [
      'Skip the train transfers and the bus station. We drive you directly between cities, with your luggage in the back and stops when you need them.',
      'Popular routes include New Jersey to Manhattan, New York to Philadelphia and New Jersey to Connecticut. Longer journeys are planned case by case.',
    ],
    covers: [
      { title: 'New Jersey ↔ New York', text: 'Through the Holland or Lincoln Tunnel, or over the George Washington Bridge.' },
      { title: 'New York ↔ Philadelphia', text: 'Door to door in around two hours, traffic permitting.' },
      { title: 'New Jersey ↔ Connecticut', text: 'Stamford, New Haven and other Connecticut towns.' },
      { title: 'Custom long-distance trips', text: 'Washington, DC and other destinations, subject to availability.' },
    ],
    goodToKnow: ['Long-distance trips are subject to availability — send your request early.', 'Mention any planned stops so we can include them.'],
    seo: {
      title: 'Intercity Car Service: NJ to NYC, Philadelphia & Connecticut | gojerzy',
      description:
        'Private intercity transportation between New Jersey, New York City, Philadelphia and Connecticut. Comfortable SUVs and family vans, door to door.',
    },
  },
  {
    slug: 'family-group-transportation',
    name: 'Family & group travel',
    icon: 'users',
    photo: photos.luggage,
    bookingType: 'family_group',
    summary: 'Spacious SUVs and family vans with room for kids, groups and luggage.',
    intro: [
      'Traveling with kids, grandparents or a group of friends? Keep everyone together in one spacious vehicle instead of splitting across two cabs.',
      'Tell us how many adults, children and bags are coming and we will match you with an SUV or a family van that fits.',
    ],
    covers: [
      { title: 'Spacious SUVs', text: 'Comfortable for smaller families and luggage.' },
      { title: 'Family vans', text: 'More seats and more cargo space for bigger groups.' },
      { title: 'Luggage-friendly', text: 'Room for suitcases, strollers and sports bags.' },
    ],
    goodToKnow: ['Note children’s ages in the special instructions so we can discuss seating.', 'Very large groups may need more than one vehicle — just ask.'],
    seo: {
      title: 'Family Transportation in New Jersey — SUVs & Family Vans | gojerzy',
      description:
        'Family and group transportation in New Jersey and New York. Spacious SUVs and family vans for airport runs, day trips and events, with room for luggage.',
    },
  },
  {
    slug: 'private-travel',
    name: 'Private travel & hourly hire',
    icon: 'compass',
    photo: photos.sunsetDrive,
    bookingType: 'hourly',
    summary: 'Custom itineraries, hourly bookings and full days with your own driver.',
    intro: [
      'Some days don’t fit a single A-to-B ride. Book a vehicle and driver by the hour or for a full day, and go where you like — shopping, sightseeing, visiting family or a string of meetings.',
      'Tell us your rough plan and we will help shape it into an itinerary that works with traffic.',
    ],
    covers: [
      { title: 'Custom itineraries', text: 'Plan the stops yourself or ask us for suggestions.' },
      { title: 'Hourly transportation', text: 'Keep the vehicle and driver for as long as you need.' },
      { title: 'Full-day trips', text: 'Day trips across New Jersey and New York.' },
    ],
    goodToKnow: ['Share your planned stops and timing in the booking form.'],
    seo: {
      title: 'Hourly Car Service & Private Driver in NJ and NYC | gojerzy',
      description:
        'Hire a private driver by the hour or for a full day in New Jersey and New York City. Custom itineraries for sightseeing, shopping and family visits.',
    },
  },
  {
    slug: 'corporate-events',
    name: 'Business & special occasions',
    icon: 'briefcase',
    photo: photos.lowerManhattan,
    bookingType: 'corporate_event',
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
