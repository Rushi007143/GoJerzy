import { site } from '../config/site'

/**
 * Address suggestions using the Google Maps JavaScript API with Places API (New):
 * AutocompleteSuggestion + AutocompleteSessionToken. The script is loaded only
 * when an address field is first focused, and only if VITE_GOOGLE_MAPS_API_KEY
 * is set. Without a key, address fields work as plain text inputs.
 */

export interface AddressSuggestion {
  placeId: string
  primary: string
  secondary: string
  full: string
}

interface PlacePrediction {
  placeId: string
  text: { toString(): string }
  mainText?: { toString(): string } | null
  secondaryText?: { toString(): string } | null
}
interface PlacesLibrary {
  AutocompleteSessionToken: new () => object
  AutocompleteSuggestion: {
    fetchAutocompleteSuggestions(req: Record<string, unknown>): Promise<{ suggestions: { placePrediction: PlacePrediction | null }[] }>
  }
}
interface GoogleMapsGlobal {
  maps: { importLibrary(name: string): Promise<unknown> }
}

declare global {
  interface Window {
    google?: GoogleMapsGlobal
    __gjMapsReady?: () => void
  }
}

export const placesEnabled = Boolean(site.googleMapsKey)

let scriptLoader: Promise<void> | null = null

/** Loads the Maps JavaScript API once (only when a key is configured). */
function loadScript(): Promise<void> {
  if (!placesEnabled) return Promise.reject(new Error('Google Maps key not configured'))
  if (scriptLoader) return scriptLoader
  scriptLoader = new Promise<void>((resolve, reject) => {
    if (window.google?.maps?.importLibrary) return resolve()
    window.__gjMapsReady = () => resolve()
    const script = document.createElement('script')
    const params = new URLSearchParams({ key: site.googleMapsKey, v: 'weekly', loading: 'async', callback: '__gjMapsReady' })
    script.src = `https://maps.googleapis.com/maps/api/js?${params.toString()}`
    script.async = true
    script.onerror = () => reject(new Error('Google Maps failed to load'))
    document.head.appendChild(script)
  }).catch((err) => {
    scriptLoader = null
    throw err
  })
  return scriptLoader
}

/** Imports one Maps JavaScript API library ("places", "routes", "maps", "marker"…). */
export async function loadMapsLibrary<T>(name: string): Promise<T> {
  await loadScript()
  return (await window.google!.maps.importLibrary(name)) as T
}

export const loadPlaces = () => loadMapsLibrary<PlacesLibrary>('places')

// Bias results toward the Jersey City / NYC area (Places allows up to 50 km).
const AREA_BIAS = { center: { lat: 40.7178, lng: -74.0431 }, radius: 50000 }

export class PlacesSession {
  private token: object | null = null

  async suggest(input: string): Promise<AddressSuggestion[]> {
    const lib = await loadPlaces()
    if (!this.token) this.token = new lib.AutocompleteSessionToken()
    const { suggestions } = await lib.AutocompleteSuggestion.fetchAutocompleteSuggestions({
      input,
      sessionToken: this.token,
      includedRegionCodes: ['us'],
      locationBias: AREA_BIAS,
      language: 'en-US',
    })
    return suggestions
      .map((s) => s.placePrediction)
      .filter((p): p is PlacePrediction => Boolean(p))
      .slice(0, 5)
      .map((p) => ({
        placeId: p.placeId,
        full: p.text.toString(),
        primary: p.mainText?.toString() ?? p.text.toString(),
        secondary: p.secondaryText?.toString() ?? '',
      }))
  }

  /** A session ends when the user picks a suggestion (keeps billing per session). */
  end() {
    this.token = null
  }
}
