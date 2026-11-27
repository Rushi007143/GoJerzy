import type { Destination } from '../content/destinations'
import type { Photo } from '../content/images'
import type { ApiTour } from './api'

/**
 * Combines the built-in destination pages with tours managed in the admin.
 * - A managed tour with the same slug can hide a destination, set its price,
 *   duration or summary, or mark it as featured.
 * - Managed tours with new slugs are added as extra destinations.
 */
export function mergeTours(base: Destination[], managed: ApiTour[], fallbackPhoto: Photo): Destination[] {
  const bySlug = new Map(managed.map((t) => [t.slug, t]))
  const merged: Destination[] = []
  for (const d of base) {
    const t = bySlug.get(d.slug)
    if (!t) {
      merged.push(d)
      continue
    }
    if (!t.isActive) continue
    merged.push({
      ...d,
      summary: t.summary?.trim() || d.summary,
      suggestedDuration: t.duration?.trim() || d.suggestedDuration,
      startingPriceCents: t.startingPriceCents ?? d.startingPriceCents,
      featured: t.isFeatured || d.featured,
      photo: t.imageUrl ? { src: t.imageUrl, alt: d.photo.alt } : d.photo,
    })
  }
  const known = new Set(base.map((d) => d.slug))
  const extras = managed
    .filter((t) => t.isActive && !known.has(t.slug))
    .sort((a, b) => a.sortOrder - b.sortOrder)
    .map<Destination>((t) => ({
      slug: t.slug,
      name: t.name,
      region: t.region,
      photo: t.imageUrl ? { src: t.imageUrl, alt: t.name } : { ...fallbackPhoto, alt: t.name },
      summary: t.summary ?? '',
      description: t.summary ? [t.summary] : [],
      highlights: [],
      tips: [],
      suggestedDuration: t.duration ?? 'Flexible',
      driveFromJerseyCity: '',
      startingPriceCents: t.startingPriceCents,
      featured: t.isFeatured,
    }))
  return [...merged, ...extras]
}

export function formatPrice(cents: number): string {
  return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: cents % 100 === 0 ? 0 : 2 }).format(cents / 100)
}
