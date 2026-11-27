import { photos, type Photo } from './images'

export type Region = 'new-york' | 'new-jersey' | 'long-distance'

export const regionLabels: Record<Region, string> = {
  'new-york': 'New York',
  'new-jersey': 'New Jersey',
  'long-distance': 'Day trips & long distance',
}

export interface Destination {
  slug: string
  name: string
  region: Region
  photo: Photo
  /** One line for cards. */
  summary: string
  /** Longer description for the destination page. */
  description: string[]
  highlights: string[]
  /** Practical notes that help plan the trip. */
  tips: string[]
  /** Suggested length of a private tour. */
  suggestedDuration: string
  /** Approximate drive time from Jersey City, traffic dependent. */
  driveFromJerseyCity: string
  /** Starting price in US cents. Leave null until the business sets one (or set it in Admin → Tours). */
  startingPriceCents: number | null
  featured?: boolean
  /** Subject to availability (long-distance trips). */
  limitedAvailability?: boolean
}

export const destinations: Destination[] = [
  {
    slug: 'manhattan',
    name: 'Manhattan',
    region: 'new-york',
    photo: photos.manhattanNight,
    summary: 'Midtown, Fifth Avenue, the Financial District and the classic skyline — on your schedule.',
    description: [
      'See Manhattan without juggling subway transfers. We plan a route around the neighborhoods you care about — Midtown and Fifth Avenue, Rockefeller Center, the Financial District, Greenwich Village or the Upper West Side — and you hop out wherever you want to explore on foot.',
      'Parking in Manhattan is limited, so we agree drop-off and pick-up points with you in advance and keep in touch on the day.',
    ],
    highlights: [
      'Fifth Avenue and Rockefeller Center',
      'Times Square and the Theater District',
      'Central Park South and Columbus Circle',
      'The Financial District and Wall Street',
      'Greenwich Village and SoHo',
    ],
    tips: [
      'Weekday mornings and Sunday mornings usually have the lightest traffic.',
      'Tell us which stops matter most so we can plan the order around traffic.',
    ],
    suggestedDuration: 'Half day or full day',
    driveFromJerseyCity: 'about 20–40 min',
    startingPriceCents: null,
    featured: true,
  },
  {
    slug: 'times-square',
    name: 'Times Square',
    region: 'new-york',
    photo: photos.timesSquare,
    summary: 'The lights, the billboards and Broadway — best after dark.',
    description: [
      'Times Square sits where Broadway meets Seventh Avenue in Midtown, surrounded by the theaters of the Broadway district. It is at its most spectacular after sunset, when the giant screens light up the whole square.',
      'We can drop you near your theater before a show and pick you up afterwards, so you skip the post-show scramble for a ride.',
    ],
    highlights: ['The illuminated billboards after dark', 'Broadway theaters', 'The red steps above the TKTS booth', 'Bryant Park, a short walk east'],
    tips: ['Evenings are the busiest — allow extra time for drop-off before a show.', 'Share your theater name so we can pick the closest drop-off point.'],
    suggestedDuration: '1–3 hours, or a show night',
    driveFromJerseyCity: 'about 20–35 min',
    startingPriceCents: null,
  },
  {
    slug: 'central-park',
    name: 'Central Park',
    region: 'new-york',
    photo: photos.centralPark,
    summary: '843 acres of lawns, lakes and landmarks in the middle of Manhattan.',
    description: [
      'Central Park runs from 59th Street to 110th Street between Fifth Avenue and Central Park West. Spend an hour by the lake or a whole afternoon walking from Bethesda Terrace to the Conservatory Garden.',
      'We drop you at the entrance closest to what you want to see and collect you at another, so you never have to walk back the way you came.',
    ],
    highlights: ['Bethesda Terrace and Fountain', 'Bow Bridge and The Lake', 'The Mall and Literary Walk', 'Strawberry Fields', 'Conservatory Garden'],
    tips: ['Columbus Circle and Fifth Avenue at 59th Street are easy drop-off points.', 'Spring and fall are especially beautiful.'],
    suggestedDuration: '2–4 hours',
    driveFromJerseyCity: 'about 25–40 min',
    startingPriceCents: null,
  },
  {
    slug: 'statue-of-liberty',
    name: 'Statue of Liberty',
    region: 'new-york',
    photo: photos.statueOfLiberty,
    summary: 'Ride to the ferry from Liberty State Park or Battery Park and spend the day on the islands.',
    description: [
      'The Statue of Liberty stands on Liberty Island in New York Harbor and can only be reached by the official ferry, which also stops at Ellis Island. Ferries leave from Liberty State Park in Jersey City and from Battery Park in Manhattan.',
      'We take you to the departure point that suits your day and pick you up when you are back on land — a short ride from most of Hudson County when you leave from Liberty State Park.',
    ],
    highlights: [
      'Liberty Island and the statue up close',
      'Ellis Island National Museum of Immigration',
      'Harbor views of Lower Manhattan',
      'Liberty State Park waterfront',
    ],
    tips: [
      'Buy ferry tickets in advance from the official ticket seller — pedestal and crown access sell out.',
      'Allow time for airport-style security screening before boarding.',
    ],
    suggestedDuration: 'Half day or longer',
    driveFromJerseyCity: 'about 10–20 min to Liberty State Park',
    startingPriceCents: null,
    featured: true,
  },
  {
    slug: 'brooklyn-bridge',
    name: 'Brooklyn Bridge',
    region: 'new-york',
    photo: photos.brooklynBridge,
    summary: 'Walk the 1883 landmark from Manhattan and meet us in DUMBO.',
    description: [
      'Opened in 1883, the Brooklyn Bridge links Lower Manhattan with Brooklyn across the East River. The elevated promenade is one of the best walks in the city, with views of the skyline and the harbor.',
      'We drop you on the Manhattan side near City Hall and wait for you in DUMBO, so you can walk across once and enjoy Brooklyn Bridge Park at the other end.',
    ],
    highlights: ['The bridge promenade', 'DUMBO and the Manhattan Bridge view on Washington Street', 'Brooklyn Bridge Park', 'Jane’s Carousel'],
    tips: ['Early morning is quieter for photos.', 'The walk across takes roughly 30–45 minutes at an easy pace.'],
    suggestedDuration: '2–3 hours',
    driveFromJerseyCity: 'about 20–35 min',
    startingPriceCents: null,
  },
  {
    slug: 'one-world-trade-center',
    name: 'One World Trade Center',
    region: 'new-york',
    photo: photos.oneWtc,
    summary: 'The 9/11 Memorial, the Oculus and the view from One World Observatory.',
    description: [
      'At 1,776 feet, One World Trade Center is the tallest building in the Western Hemisphere. One World Observatory near the top looks out over all five boroughs and New Jersey.',
      'At its foot, the 9/11 Memorial pools and Museum honor the lives lost in 2001 and 1993. The Oculus transit hub next door is an architectural sight of its own.',
    ],
    highlights: ['One World Observatory', '9/11 Memorial & Museum', 'The Oculus', 'Brookfield Place and the Hudson River waterfront'],
    tips: ['Observatory and museum tickets are timed — book ahead.', 'Combine with the Financial District or Battery Park.'],
    suggestedDuration: 'Half day',
    driveFromJerseyCity: 'about 15–30 min',
    startingPriceCents: null,
  },
  {
    slug: 'jersey-city-waterfront',
    name: 'Jersey City waterfront',
    region: 'new-jersey',
    photo: photos.jerseyCity,
    summary: 'Exchange Place, Paulus Hook and some of the best skyline views anywhere.',
    description: [
      'The Hudson River Waterfront Walkway runs along Jersey City’s edge, with Lower Manhattan straight across the water. Exchange Place and Paulus Hook have restaurants, cafés and some of the most photographed skyline views in the region.',
      'It is our home turf — ideal for a relaxed evening, a sunset photo stop or the start of a longer day out.',
    ],
    highlights: ['Exchange Place skyline views', 'Paulus Hook', 'Hudson River Waterfront Walkway', 'Newport and the waterfront promenade'],
    tips: ['Sunset and blue hour are the best times for skyline photos.'],
    suggestedDuration: '1–3 hours',
    driveFromJerseyCity: 'local',
    startingPriceCents: null,
  },
  {
    slug: 'hoboken',
    name: 'Hoboken',
    region: 'new-jersey',
    photo: photos.hoboken,
    summary: 'Washington Street, waterfront parks and Midtown views from the mile-square city.',
    description: [
      'Hoboken packs a lot into about a square mile: brownstone streets, the restaurants and shops of Washington Street, and waterfront parks facing Midtown Manhattan. It is also the birthplace of Frank Sinatra.',
      'The historic Hoboken Terminal anchors the south end of town, and Pier A Park and Sinatra Drive make for an easy waterfront stroll.',
    ],
    highlights: ['Washington Street dining and shops', 'Pier A Park', 'Hoboken Terminal', 'Sinatra Drive waterfront', 'Elysian Park'],
    tips: ['Street parking is tight — we drop you off and collect you at a set time.'],
    suggestedDuration: '2–4 hours',
    driveFromJerseyCity: 'about 10–20 min',
    startingPriceCents: null,
  },
  {
    slug: 'liberty-state-park',
    name: 'Liberty State Park',
    region: 'new-jersey',
    photo: photos.libertyStatePark,
    summary: 'Harbor views, the historic rail terminal and the ferry to Lady Liberty.',
    description: [
      'Liberty State Park covers more than 1,200 acres on the Jersey City waterfront, with wide views of the Statue of Liberty, Ellis Island and Lower Manhattan.',
      'The historic Central Railroad of New Jersey Terminal, where many immigrants began their journey into America, sits inside the park. Liberty Science Center and the Empty Sky 9/11 memorial are nearby, and the Statue of Liberty ferry departs from here.',
    ],
    highlights: [
      'Liberty Walk promenade',
      'Central Railroad of New Jersey Terminal',
      'Empty Sky memorial',
      'Liberty Science Center',
      'Statue of Liberty ferry',
    ],
    tips: ['Pair it with the Statue of Liberty and Ellis Island for a full day.'],
    suggestedDuration: '2–4 hours',
    driveFromJerseyCity: 'about 10–20 min',
    startingPriceCents: null,
  },
  {
    slug: 'princeton',
    name: 'Princeton',
    region: 'new-jersey',
    photo: photos.princeton,
    summary: 'Ivy League campus walks, Palmer Square and a relaxed small-town day.',
    description: [
      'Princeton is a classic New Jersey day trip: the Gothic architecture of Princeton University, the shops and cafés of Palmer Square, and quiet tree-lined streets.',
      'Walk past Nassau Hall and the University Chapel, visit the Princeton University Art Museum, and have lunch on Nassau Street before heading home.',
    ],
    highlights: ['Princeton University campus', 'Nassau Hall', 'Princeton University Chapel', 'Princeton University Art Museum', 'Palmer Square'],
    tips: ['Check campus events — commencement and reunions weekends get very busy.'],
    suggestedDuration: 'Half day or full day',
    driveFromJerseyCity: 'about 1 hr',
    startingPriceCents: null,
  },
  {
    slug: 'atlantic-city',
    name: 'Atlantic City',
    region: 'new-jersey',
    photo: photos.atlanticCity,
    summary: 'The original boardwalk, Steel Pier, beaches and casinos at the Jersey Shore.',
    description: [
      'Atlantic City’s boardwalk opened in 1870 — the first in the United States — and still runs for miles along the beach. Steel Pier has rides and a giant Ferris wheel over the ocean.',
      'Spend the day on the beach and the boardwalk, enjoy a show or dinner, and ride home without worrying about the Garden State Parkway traffic.',
    ],
    highlights: ['The Atlantic City Boardwalk', 'Steel Pier', 'Beaches along the boardwalk', 'Casinos and shows (21+)'],
    tips: ['Summer weekends are busiest on the Parkway — leave early.'],
    suggestedDuration: 'Full day',
    driveFromJerseyCity: 'about 2 hrs',
    startingPriceCents: null,
  },
  {
    slug: 'niagara-falls',
    name: 'Niagara Falls',
    region: 'long-distance',
    photo: photos.niagaraFalls,
    summary: 'A private multi-day road trip to one of North America’s great natural wonders.',
    description: [
      'Niagara Falls is about 400 miles from Jersey City — a long drive best planned as a two-day or longer private trip. Three waterfalls make up Niagara: Horseshoe Falls, American Falls and Bridal Veil Falls.',
      'On the US side, Niagara Falls State Park offers boat rides to the base of the falls and walkways right beside the water. Visiting the Canadian side requires a valid passport or other accepted travel document.',
    ],
    highlights: [
      'Horseshoe Falls',
      'American Falls and Bridal Veil Falls',
      'Niagara Falls State Park',
      'Boat ride to the base of the falls',
      'Cave of the Winds',
    ],
    tips: ['Plan at least two days.', 'Bring passports for everyone if you want to cross into Canada.'],
    suggestedDuration: '2 days or more',
    driveFromJerseyCity: 'about 7 hrs',
    startingPriceCents: null,
    featured: true,
    limitedAvailability: true,
  },
  {
    slug: 'philadelphia',
    name: 'Philadelphia',
    region: 'long-distance',
    photo: photos.philadelphia,
    summary: 'Independence Hall, the Liberty Bell and Reading Terminal Market in one easy day.',
    description: [
      'Philadelphia is where the Declaration of Independence and the US Constitution were signed. Independence National Historical Park brings together Independence Hall and the Liberty Bell within a few blocks.',
      'Add lunch at Reading Terminal Market, a run up the “Rocky Steps” at the Philadelphia Museum of Art, or a walk through Old City.',
    ],
    highlights: ['Independence Hall', 'The Liberty Bell', 'Reading Terminal Market', 'Philadelphia Museum of Art', 'Old City and Elfreth’s Alley'],
    tips: ['Independence Hall entry uses timed tickets for much of the year.'],
    suggestedDuration: 'Full day',
    driveFromJerseyCity: 'about 1 hr 45 min',
    startingPriceCents: null,
    featured: true,
    limitedAvailability: true,
  },
  {
    slug: 'washington-dc',
    name: 'Washington, DC',
    region: 'long-distance',
    photo: photos.washingtonDc,
    summary: 'The National Mall, the monuments and the Smithsonian — as a long day or an overnight trip.',
    description: [
      'The National Mall stretches from the US Capitol to the Lincoln Memorial, lined with monuments and Smithsonian museums — most of which are free to visit.',
      'DC works as a very long day trip or, more comfortably, an overnight stay. We plan drop-offs between the sights so you spend your time seeing them, not walking between them.',
    ],
    highlights: ['The US Capitol', 'Lincoln Memorial and Reflecting Pool', 'Washington Monument', 'Smithsonian museums', 'The White House (exterior)'],
    tips: ['Consider an overnight trip — the drive is around four hours each way.'],
    suggestedDuration: 'Long day or overnight',
    driveFromJerseyCity: 'about 4 hrs',
    startingPriceCents: null,
    featured: true,
    limitedAvailability: true,
  },
]

export const getDestination = (slug: string) => destinations.find((d) => d.slug === slug)
