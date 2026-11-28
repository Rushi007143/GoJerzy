import { describe, expect, it } from 'vitest'
import { destinations } from '../content/destinations'
import { experiences } from '../content/experiences'
import type { ApiExperience, ApiTour } from './api'
import { formatPrice, mergeExperiences, mergeTours } from './tours'
import { formatPhoneDisplay, telHref } from './phone'

const tour = (over: Partial<ApiTour>): ApiTour => ({
  id: 1,
  slug: 'manhattan',
  name: 'Manhattan',
  region: 'new-york',
  summary: null,
  duration: null,
  startingPriceCents: null,
  priceNote: null,
  imageUrl: null,
  isActive: true,
  isFeatured: false,
  sortOrder: 0,
  ...over,
})

describe('mergeTours', () => {
  it('applies admin price and hides inactive destinations', () => {
    const merged = mergeTours(destinations, [tour({ startingPriceCents: 25000 }), tour({ id: 2, slug: 'hoboken', isActive: false })])
    expect(merged.find((d) => d.slug === 'manhattan')?.startingPriceCents).toBe(25000)
    expect(merged.find((d) => d.slug === 'hoboken')).toBeUndefined()
    expect(merged.length).toBe(destinations.length - 1)
  })
  it('adds new managed destinations without a photo until one is uploaded', () => {
    const merged = mergeTours(destinations, [
      tour({ id: 3, slug: 'sandy-hook', name: 'Sandy Hook', region: 'new-jersey', summary: 'Beaches and a lighthouse' }),
    ])
    expect(merged.at(-1)).toMatchObject({ slug: 'sandy-hook', name: 'Sandy Hook', summary: 'Beaches and a lighthouse', photo: null })
  })
  it('applies edited content, photo and location', () => {
    const merged = mergeTours(destinations, [
      tour({
        slug: 'cape-may',
        name: 'Cape May',
        region: 'new-jersey',
        imageUrl: 'https://example.com/cm.jpg',
        imageAlt: 'Our photo',
        latitude: 1,
        longitude: 2,
        content: { whyVisit: 'Edited', activities: [] },
      }),
    ])
    const cm = merged.find((d) => d.slug === 'cape-may')!
    expect(cm).toMatchObject({ whyVisit: 'Edited', photo: { src: 'https://example.com/cm.jpg', alt: 'Our photo' }, lat: 1, lng: 2 })
    expect(cm.activities.length).toBeGreaterThan(0)
  })
  it('never invents prices, and every destination has the required fields', () => {
    expect(destinations.every((d) => d.startingPriceCents === null)).toBe(true)
    const slugs = new Set(destinations.map((d) => d.slug))
    expect(slugs.size).toBe(destinations.length)
    for (const d of destinations) {
      expect(d.categories.length, d.slug).toBeGreaterThan(0)
      expect(d.whyVisit, d.slug).not.toBe('')
      expect(d.bestSeason, d.slug).not.toBe('')
      expect(d.lat, d.slug).not.toBeNull()
      for (const n of [...d.nearby, ...d.combos]) expect(slugs.has(n), `${d.slug} → ${n}`).toBe(true)
      if (d.officialUrl) expect(d.officialUrl).toMatch(/^https:\/\//)
    }
  })
})

describe('mergeExperiences', () => {
  const managed = (over: Partial<ApiExperience>): ApiExperience => ({
    id: 1,
    slug: 'new-jersey-discovery',
    name: 'New Jersey Discovery',
    isActive: true,
    isFeatured: true,
    sortOrder: 10,
    startingPriceCents: null,
    data: null,
    ...over,
  })
  it('keeps built-in content when the admin record has no data, and hides inactive ones', () => {
    const merged = mergeExperiences(experiences, [managed({ startingPriceCents: 40000 }), managed({ id: 2, slug: 'niagara-falls-road-trip', isActive: false })])
    expect(merged.find((e) => e.slug === 'new-jersey-discovery')).toMatchObject({ startingPriceCents: 40000, days: experiences[0].days })
    expect(merged.find((e) => e.slug === 'niagara-falls-road-trip')).toBeUndefined()
  })
  it('uses edited data and adds new experiences', () => {
    const merged = mergeExperiences(experiences, [
      managed({ data: { summary: 'Edited', days: [{ title: 'Only day', stops: [{ name: 'Liberty State Park' }] }] } }),
      managed({ id: 9, slug: 'sandy-hook-day', name: 'Sandy Hook Day', data: { minDays: 1, days: [{ title: 'Beach', stops: [{ name: 'Sandy Hook' }] }] } }),
    ])
    expect(merged[0]).toMatchObject({ summary: 'Edited', days: [{ title: 'Only day' }] })
    expect(merged.at(-1)).toMatchObject({ slug: 'sandy-hook-day', bookingType: 'day_trip' })
  })
  it('links only to destinations that exist', () => {
    const slugs = new Set(destinations.map((d) => d.slug))
    for (const e of experiences) {
      expect(slugs.has(e.photoFrom), e.slug).toBe(true)
      for (const s of e.days.flatMap((d) => d.stops)) if (s.destinationSlug) expect(slugs.has(s.destinationSlug), `${e.slug} → ${s.destinationSlug}`).toBe(true)
    }
  })
})

describe('formatting', () => {
  it('formats prices and phones', () => {
    expect(formatPrice(25000)).toBe('$250')
    expect(formatPrice(24999)).toBe('$249.99')
    expect(formatPhoneDisplay('+12015550100')).toBe('(201) 555-0100')
    expect(telHref('+1 (201) 555-0100')).toBe('tel:+12015550100')
  })
})
