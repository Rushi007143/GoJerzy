import { describe, expect, it } from 'vitest'
import { destinations } from '../content/destinations'
import { photos } from '../content/images'
import type { ApiTour } from './api'
import { formatPrice, mergeTours } from './tours'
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
    const merged = mergeTours(destinations, [tour({ startingPriceCents: 25000 }), tour({ id: 2, slug: 'hoboken', isActive: false })], photos.openRoad)
    expect(merged.find((d) => d.slug === 'manhattan')?.startingPriceCents).toBe(25000)
    expect(merged.find((d) => d.slug === 'hoboken')).toBeUndefined()
    expect(merged.length).toBe(destinations.length - 1)
  })
  it('adds new managed tours', () => {
    const merged = mergeTours(
      destinations,
      [tour({ id: 3, slug: 'cape-may', name: 'Cape May', region: 'new-jersey', summary: 'Victorian seaside town' })],
      photos.openRoad,
    )
    expect(merged.at(-1)).toMatchObject({ slug: 'cape-may', name: 'Cape May', summary: 'Victorian seaside town' })
  })
  it('never invents prices', () => {
    expect(destinations.every((d) => d.startingPriceCents === null)).toBe(true)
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
