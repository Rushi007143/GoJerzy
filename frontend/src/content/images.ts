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
  luggage: { src: 'photo-1763569799665-485826a970f6', alt: 'Van cargo space packed with suitcases and bags for a family trip' },
  lowerManhattan: { src: 'photo-1765187275519-547fb2d0bb6a', alt: 'New York City skyline with One World Trade Center' },
} satisfies Record<string, Photo>

export type PhotoKey = keyof typeof photos
