import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import { defaultPolicies, type Policies } from '../config/policies'
import { site } from '../config/site'
import { destinations as staticDestinations, type Destination } from '../content/destinations'
import { photos } from '../content/images'
import { apiEnabled, getPublicSettings, getPublicTours, type ApiTour } from '../lib/api'
import { mergeTours } from '../lib/tours'

export interface ContactInfo {
  phone: string
  whatsapp: string
  email: string
  hours: string
}

interface SiteSettingsValue {
  contact: ContactInfo
  policies: Policies
  destinations: Destination[]
}

const envContact: ContactInfo = { phone: site.phone, whatsapp: site.whatsapp, email: site.email, hours: site.hours }

const SiteSettingsContext = createContext<SiteSettingsValue>({
  contact: envContact,
  policies: defaultPolicies,
  destinations: staticDestinations,
})

/**
 * Starts from build-time configuration and, when the API is connected,
 * overlays contact details, policies and tour settings saved in the admin.
 */
export function SiteSettingsProvider({ children }: { children: ReactNode }) {
  const [contact, setContact] = useState(envContact)
  const [policies, setPolicies] = useState(defaultPolicies)
  const [apiTours, setApiTours] = useState<ApiTour[] | null>(null)

  useEffect(() => {
    if (!apiEnabled) return
    const ctrl = new AbortController()
    getPublicSettings(ctrl.signal)
      .then((s) => {
        setContact((c) => ({
          phone: s.contact.phone || c.phone,
          whatsapp: (s.contact.whatsapp || c.whatsapp).replace(/\D/g, ''),
          email: s.contact.email || c.email,
          hours: s.contact.hours || c.hours,
        }))
        setPolicies((p) => {
          const next = { ...p }
          for (const k of Object.keys(p) as (keyof Policies)[]) {
            const v = s.policies[k]
            if (typeof v === 'string' && v.trim()) next[k] = v.trim()
          }
          return next
        })
      })
      .catch(() => {
        /* fall back to build-time settings */
      })
    getPublicTours(ctrl.signal)
      .then((r) => setApiTours(r.tours))
      .catch(() => {})
    return () => ctrl.abort()
  }, [])

  const value = useMemo<SiteSettingsValue>(
    () => ({ contact, policies, destinations: apiTours ? mergeTours(staticDestinations, apiTours, photos.openRoad) : staticDestinations }),
    [contact, policies, apiTours],
  )

  return <SiteSettingsContext.Provider value={value}>{children}</SiteSettingsContext.Provider>
}

export const useSiteSettings = () => useContext(SiteSettingsContext)
