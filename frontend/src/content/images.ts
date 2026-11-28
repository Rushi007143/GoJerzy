/**
 * Photography. Default images are free-license Unsplash photos (unsplash.com/license),
 * served from Unsplash's image CDN so they're resized and compressed per device.
 *
 * To use your own photos, put files in /public/images and set `src` to e.g.
 * '/images/my-suv.jpg' — any value that isn't an Unsplash id is used as-is.
 */
export interface Photo {
  src: string
  alt: string
}

const UNSPLASH = 'https://images.unsplash.com/'

const isUnsplashId = (src: string) => /^photo-[\w-]+$/.test(src)

export function photoUrl(photo: Photo | string, width: number, aspect?: number): string {
  const src = typeof photo === 'string' ? photo : photo.src
  if (!isUnsplashId(src)) return src
  const params = new URLSearchParams({ auto: 'format', fit: 'crop', w: String(width), q: '70' })
  if (aspect) params.set('h', String(Math.round(width / aspect)))
  return `${UNSPLASH}${src}?${params.toString()}`
}

export function photoSrcSet(photo: Photo | string, aspect?: number, widths = [480, 768, 1080, 1440, 1920]): string | undefined {
  const src = typeof photo === 'string' ? photo : photo.src
  if (!isUnsplashId(src)) return undefined
  return widths.map((w) => `${photoUrl(src, w, aspect)} ${w}w`).join(', ')
}

export const photos = {
  heroSkyline: { src: 'photo-1514565131-fce0801e5785', alt: 'Lower Manhattan skyline at dusk, seen across the Hudson River' },
  statueOfLiberty: { src: 'photo-1605130284535-11dd9eedc58a', alt: 'The Statue of Liberty in front of the Manhattan skyline' },
  centralPark: { src: 'photo-1568515387631-8b650bbcdb90', alt: 'Aerial view of Central Park with the Manhattan skyline behind it' },
  brooklynBridge: { src: 'photo-1467521335787-2f0fc0f0e9a0', alt: 'The Brooklyn Bridge stretching toward Manhattan' },
  timesSquare: { src: 'photo-1582760548598-0bccdf815aa2', alt: 'Crowds walking through Times Square at dusk' },
  oneWtc: { src: 'photo-1453284441168-8780c9f52097', alt: 'Lower Manhattan skyline with One World Trade Center' },
  manhattanNight: { src: 'photo-1485628422839-535cff5a812c', alt: 'One World Trade Center and Lower Manhattan towers lit up at night' },
  midtownCabs: { src: 'photo-1496442226666-8d4d0e62e6e9', alt: 'Billboards and traffic in Times Square, Manhattan' },
  jerseyCity: { src: 'photo-1642266119829-724a103be644', alt: 'View across the Hudson River from the New Jersey waterfront' },
  libertyStatePark: { src: 'photo-1613753298916-8f057bfb9173', alt: 'Skyline across the water from Liberty State Park' },
  hoboken: { src: 'photo-1641827970914-67d233764c36', alt: 'Historic terminal building with a clock tower on the Hoboken waterfront' },
  princeton: { src: 'photo-1795208975120-21db4bd2a51d', alt: 'People walking past a stone Collegiate Gothic archway on a campus lawn' },
  atlanticCity: { src: 'photo-1623655892448-f9ae504c2c91', alt: 'Ferris wheel on the pier at Atlantic City' },
  niagaraFalls: { src: 'photo-1533094602577-198d3beab8ea', alt: 'Niagara Falls pouring into the river below' },
  philadelphia: { src: 'photo-1569761316261-9a8696fa2ca3', alt: 'Aerial view of the Philadelphia skyline' },
  washingtonDc: { src: 'photo-1581097543550-b3cbe2e6ea6e', alt: 'The United States Capitol in Washington, DC' },
  airport: { src: 'photo-1655919640606-28088c64edb0', alt: 'Traveler walking through a bright airport terminal' },
  openRoad: { src: 'photo-1592505563190-d92955db7a1e', alt: 'Open highway under a blue sky' },
  sunsetDrive: { src: 'photo-1763995222578-19d1d8160ab8', alt: 'A car driving along a road at sunset' },
  luggage: { src: 'photo-1763569799665-485826a970f6', alt: 'Cargo space packed with suitcases and bags for a family trip' },
  lowerManhattan: { src: 'photo-1765187275519-547fb2d0bb6a', alt: 'New York City skyline with One World Trade Center' },
  // Destination photos added in the November 2026 upgrade (free Unsplash photos whose pages name the place).
  weehawken: { src: 'photo-1748896684571-be59a1f29323', alt: 'The New York City skyline seen across the Hudson River from Weehawken' },
  patersonFalls: { src: 'photo-1581977785765-d4eebf61b3b4', alt: 'Rock cliffs beside the Great Falls of the Passaic River in Paterson' },
  groundsForSculpture: { src: 'photo-1658581754467-2021402cc8d6', alt: 'A blue bird sculpture on the grounds of Grounds For Sculpture' },
  delawareWaterGap: { src: 'photo-1650425450911-0febee5274a2', alt: 'The Delaware River winding between forested mountains at the Delaware Water Gap' },
  capeMay: { src: 'photo-1663776600463-50f3d0103fd4', alt: 'The Cape May lighthouse standing above a grassy field' },
  asburyPark: { src: 'photo-1703145216744-46e0f07a2695', alt: 'A carousel in Asbury Park, New Jersey' },
  pointPleasant: { src: 'photo-1747254855635-8b5343757a2a', alt: 'Birds flying over the ocean at sunset at Point Pleasant Beach' },
  jerseyShore: { src: 'photo-1791572387647-f2519b13c143', alt: 'Beachgoers with umbrellas and a lifeguard chair on a Jersey Shore beach' },
  manhattanNightSkyline: { src: 'photo-1754766621748-2a96cbf56a1f', alt: 'The Manhattan skyline lit up at night' },
  libertyHarbor: { src: 'photo-1565475783696-96001eff1b45', alt: 'The Statue of Liberty in New York Harbor, near Ellis Island' },
  dumbo: { src: 'photo-1794013623949-6d1f3f3d633b', alt: 'A cobblestone street in DUMBO with the Manhattan Bridge behind it' },
  brooklynHeights: { src: 'photo-1672777839514-d1fffda529b8', alt: 'Lower Manhattan across the East River, seen from Brooklyn Heights' },
  hudsonYards: { src: 'photo-1672434056515-e929a6148aae', alt: 'Trains in the rail yard beside the towers of Hudson Yards' },
  unisphere: { src: 'photo-1750730677251-86dab08ffd90', alt: 'The Unisphere in Flushing Meadows Corona Park, Queens' },
  hudsonHighlands: { src: 'photo-1753572891461-cc1cdc1cc287', alt: 'The Hudson River between green mountains near Cold Spring' },
  beacon: { src: 'photo-1746912151904-0db3c0a43277', alt: 'A person walking across a bridge in Beacon, New York' },
  catskills: { src: 'photo-1560880944-796251b78b4c', alt: 'Rolling green hills in the Catskills' },
  poconos: { src: 'photo-1676308916608-ce5afc45c9e5', alt: 'A hiker standing on a rock beside a river in the Poconos' },
  newHope: { src: 'photo-1663103732984-165cd8e7c948', alt: 'New Hope and the Delaware River from above' },
  lancaster: { src: 'photo-1721524412074-bf8137be6de5', alt: 'A covered bridge beyond a picnic area in Lancaster County' },
  mystic: { src: 'photo-1584378110532-0b19152ca837', alt: 'A boat on the Mystic River beside waterfront buildings in Mystic, Connecticut' },
} satisfies Record<string, Photo>

export type PhotoKey = keyof typeof photos
