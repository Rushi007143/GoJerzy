/**
 * Business configuration, read from VITE_* environment variables at build time.
 * Anything left empty is treated as "not configured" and the matching button,
 * link or structured-data field is hidden — the site never shows a made-up
 * phone number, email or price.
 *
 * When the backend is connected, values saved in Admin → Settings override
 * these at runtime (see SiteSettingsProvider).
 */
type Env = Record<string, string | boolean | undefined>

const read = (env: Env, key: string): string => {
  const v = env[key]
  return typeof v === 'string' ? v.trim() : ''
}

export interface SiteConfig {
  name: string
  tagline: string
  url: string
  apiUrl: string
  phone: string
  whatsapp: string
  email: string
  city: string
  region: string
  hours: string
  instagramUrl: string
  facebookUrl: string
  googleReviewsUrl: string
  googleMapsKey: string
  routerMode: 'browser' | 'hash'
}

export function buildSiteConfig(env: Env): SiteConfig {
  return {
    name: 'gojerzy',
    tagline: 'Your Journey. Your Way.',
    url: (read(env, 'VITE_SITE_URL') || 'https://www.gojerzy.com').replace(/\/+$/, ''),
    apiUrl: read(env, 'VITE_API_URL').replace(/\/+$/, ''),
    phone: read(env, 'VITE_BUSINESS_PHONE'),
    whatsapp: read(env, 'VITE_WHATSAPP_NUMBER').replace(/\D/g, ''),
    email: read(env, 'VITE_BUSINESS_EMAIL'),
    city: read(env, 'VITE_BUSINESS_CITY') || 'Jersey City',
    region: read(env, 'VITE_BUSINESS_REGION') || 'NJ',
    hours: read(env, 'VITE_BUSINESS_HOURS'),
    instagramUrl: read(env, 'VITE_INSTAGRAM_URL'),
    facebookUrl: read(env, 'VITE_FACEBOOK_URL'),
    googleReviewsUrl: read(env, 'VITE_GOOGLE_REVIEWS_URL'),
    googleMapsKey: read(env, 'VITE_GOOGLE_MAPS_API_KEY'),
    routerMode: read(env, 'VITE_ROUTER_MODE') === 'hash' ? 'hash' : 'browser',
  }
}

// import.meta.env is undefined when content is loaded by the Node prerender script.
export const site: SiteConfig = buildSiteConfig((import.meta.env ?? {}) as Env)
