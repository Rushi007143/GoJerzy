export interface AreaGroup {
  id: string
  title: string
  intro: string
  places: { name: string; text: string }[]
  note?: string
}

export const serviceAreas: AreaGroup[] = [
  {
    id: 'new-jersey',
    title: 'New Jersey',
    intro: 'Our home state. Rides around town, to the airports and into the city.',
    places: [
      { name: 'Jersey City', text: 'Downtown, Journal Square, the Heights, Bergen-Lafayette and the waterfront.' },
      { name: 'Hoboken', text: 'Door-to-door rides around the mile-square city and to Newark Airport.' },
      { name: 'Newark', text: 'Home to Newark Liberty International Airport and Newark Penn Station.' },
      { name: 'Elizabeth', text: 'Minutes from Newark Airport and the Port Newark–Elizabeth area.' },
      { name: 'Edison', text: 'Rides from Middlesex County to the airports, New York and beyond.' },
      { name: 'Woodbridge', text: 'Convenient for Newark Airport runs and trips to the city.' },
      { name: 'Princeton', text: 'Transfers between Princeton and Newark, JFK or Philadelphia airports.' },
    ],
    note: 'Plus surrounding towns — if you don’t see yours, send a request and we’ll let you know.',
  },
  {
    id: 'new-york',
    title: 'New York City',
    intro: 'Rides into and around the five boroughs, from New Jersey or within the city.',
    places: [
      { name: 'Manhattan', text: 'Hotels, offices and attractions from the Financial District to Harlem.' },
      { name: 'Brooklyn', text: 'DUMBO, Williamsburg, Park Slope and beyond.' },
      { name: 'Queens', text: 'Home to JFK and LaGuardia airports.' },
      { name: 'The Bronx', text: 'Including Yankee Stadium and the Bronx Zoo area.' },
    ],
  },
  {
    id: 'beyond',
    title: 'Further afield',
    intro: 'Longer trips planned case by case.',
    places: [
      { name: 'Philadelphia', text: 'City trips and Philadelphia International Airport.' },
      { name: 'Connecticut', text: 'Stamford, New Haven and other Connecticut towns.' },
      { name: 'Washington, DC', text: 'Long day trips or overnight journeys.' },
    ],
    note: 'Long-distance trips are subject to availability.',
  },
]
