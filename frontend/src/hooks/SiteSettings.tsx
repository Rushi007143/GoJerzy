import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import { defaultPolicies, type Policies } from '../config/policies'
import { site } from '../config/site'
import { defaultServiceArea, defaultVehicle, type ServiceArea, type Vehicle } from '../config/vehicles'
import { destinations as staticDestinations, type Destination } from '../content/destinations'
import { experiences as staticExperiences, type Experience } from '../content/experiences'
import { apiEnabled, getPublicExperiences, getPublicSettings, getPublicTours, type ApiExperience, type ApiTour, type PublicSettings } from '../lib/api'
import { mergeExperiences, mergeTours } from '../lib/tours'

export interface ContactInfo {
  phone: string
  whatsapp: string
  email: string
  hours: string
}

export interface PricingInfo {
  /** Owner switched on local-ride fare estimates. */
  localEstimates: boolean
  tours: NonNullable<NonNullable<PublicSettings['pricing']>['tours']> | null
  inclusions: string[]
  exclusions: string[]
  customNote: string | null
}

interface SiteSettingsValue {
  contact: ContactInfo
  policies: Policies
  destinations: Destination[]
  experiences: Experience[]
  vehicle: Vehicle
  serviceArea: ServiceArea
  pricing: PricingInfo
  /** The owner publishes busy times on the site. */
  showAvailability: boolean
}

const envContact: ContactInfo = { phone: site.phone, whatsapp: site.whatsapp, email: site.email, hours: site.hours }
const defaultPricing: PricingInfo = { localEstimates: false, tours: null, inclusions: [], exclusions: [], customNote: null }

const SiteSettingsContext = createContext<SiteSettingsValue>({
  contact: envContact,
  policies: defaultPolicies,
  destinations: staticDestinations,
  experiences: staticExperiences,
  vehicle: defaultVehicle,
  serviceArea: defaultServiceArea,
  pricing: defaultPricing,
  showAvailability: false,
})

/**
 * Starts from build-time configuration and, when the API is connected,
 * overlays contact details, policies, vehicle details, pricing, destinations
 * and experiences saved in the admin.
 */
export function SiteSettingsProvider({ children }: { children: ReactNode }) {
  const [contact, setContact] = useState(envContact)
  const [policies, setPolicies] = useState(defaultPolicies)
  const [vehicle, setVehicle] = useState(defaultVehicle)
  const [serviceArea, setServiceArea] = useState(defaultServiceArea)
  const [pricing, setPricing] = useState(defaultPricing)
  const [showAvailability, setShowAvailability] = useState(false)
  const [apiTours, setApiTours] = useState<ApiTour[] | null>(null)
  const [apiExperiences, setApiExperiences] = useState<ApiExperience[] | null>(null)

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
        if (s.vehicle) setVehicle({ ...defaultVehicle, ...s.vehicle })
        if (s.serviceArea) setServiceArea({ ...defaultServiceArea, ...s.serviceArea })
        if (s.pricing) setPricing({ ...defaultPricing, ...s.pricing })
        setShowAvailability(Boolean(s.availability?.showPublicAvailability))
      })
      .catch(() => {
        /* fall back to build-time settings */
      })
    getPublicTours(ctrl.signal)
      .then((r) => setApiTours(r.tours))
      .catch(() => {})
    getPublicExperiences(ctrl.signal)
      .then((r) => setApiExperiences(r.experiences))
      .catch(() => {})
    return () => ctrl.abort()
  }, [])

  const value = useMemo<SiteSettingsValue>(
    () => ({
      contact,
      policies,
      vehicle,
      serviceArea,
      pricing,
      showAvailability,
      destinations: apiTours ? mergeTours(staticDestinations, apiTours) : staticDestinations,
      experiences: apiExperiences ? mergeExperiences(staticExperiences, apiExperiences) : staticExperiences,
    }),
    [contact, policies, vehicle, serviceArea, pricing, showAvailability, apiTours, apiExperiences],
  )

  return <SiteSettingsContext.Provider value={value}>{children}</SiteSettingsContext.Provider>
}

export const useSiteSettings = () => useContext(SiteSettingsContext)

/** Photo for an experience: its own upload, else the photo of its main destination. */
export function experiencePhoto(e: Experience, destinations: Destination[]) {
  if (e.photoUrl) return { src: e.photoUrl, alt: e.photoAlt || e.name }
  return destinations.find((d) => d.slug === e.photoFrom)?.photo ?? staticDestinations.find((d) => d.slug === e.photoFrom)?.photo ?? null
}
