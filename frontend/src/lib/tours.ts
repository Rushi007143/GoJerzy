import type { Destination } from '../content/destinations'
import type { Experience } from '../content/experiences'
import type { Interest } from './booking'
import type { ApiExperience, ApiTour, DestinationContent } from './api'

const INTERESTS: Interest[] = ['city', 'nature', 'beach', 'history', 'shopping', 'food', 'family', 'photography', 'romantic', 'adventure']
const asInterests = (list: string[] | undefined) => (list ?? []).filter((c): c is Interest => (INTERESTS as string[]).includes(c))
const nonEmpty = <T>(list: T[] | undefined, fallback: T[]) => (list && list.length ? list : fallback)
const text = (v: string | null | undefined, fallback: string) => (v && v.trim() ? v.trim() : fallback)

function applyContent(d: Destination, c: DestinationContent | undefined): Destination {
  if (!c) return d
  return {
    ...d,
    description: nonEmpty(c.description, d.description),
    whyVisit: text(c.whyVisit, d.whyVisit),
    highlights: nonEmpty(c.highlights, d.highlights),
    activities: nonEmpty(c.activities, d.activities),
    nearby: nonEmpty(c.nearby, d.nearby),
    tips: nonEmpty(c.tips, d.tips),
    bestSeason: text(c.bestSeason, d.bestSeason),
    suggestedDuration: text(c.recommendedDuration, d.suggestedDuration),
    combos: nonEmpty(c.combos, d.combos),
  }
}

/**
 * Combines the built-in destination pages with destinations managed in the admin.
 * - A managed destination with the same slug can hide it, set its price, photo,
 *   location and content, or mark it as featured.
 * - Managed destinations with new slugs are added to the directory.
 */
export function mergeTours(base: Destination[], managed: ApiTour[]): Destination[] {
  const bySlug = new Map(managed.map((t) => [t.slug, t]))
  const merged: Destination[] = []
  for (const d of base) {
    const t = bySlug.get(d.slug)
    if (!t) {
      merged.push(d)
      continue
    }
    if (!t.isActive) continue
    merged.push(
      applyContent(
        {
          ...d,
          name: text(t.name, d.name),
          region: t.region ?? d.region,
          summary: text(t.summary, d.summary),
          suggestedDuration: text(t.duration, d.suggestedDuration),
          startingPriceCents: t.startingPriceCents ?? d.startingPriceCents,
          featured: t.isFeatured || d.featured,
          photo: t.imageUrl ? { src: t.imageUrl, alt: text(t.imageAlt, d.photo?.alt ?? d.name) } : d.photo,
          categories: nonEmpty(asInterests(t.categories), d.categories),
          location: text(t.location, d.location),
          lat: t.latitude ?? d.lat,
          lng: t.longitude ?? d.lng,
          officialUrl: t.officialUrl ?? d.officialUrl,
          officialLabel: t.officialLabel ?? d.officialLabel,
        },
        t.content,
      ),
    )
  }
  const known = new Set(base.map((d) => d.slug))
  const extras = managed
    .filter((t) => t.isActive && !known.has(t.slug))
    .sort((a, b) => a.sortOrder - b.sortOrder)
    .map<Destination>((t) =>
      applyContent(
        {
          slug: t.slug,
          name: t.name,
          region: t.region,
          location: t.location ?? '',
          lat: t.latitude ?? null,
          lng: t.longitude ?? null,
          photo: t.imageUrl ? { src: t.imageUrl, alt: text(t.imageAlt, t.name) } : null,
          categories: asInterests(t.categories),
          summary: t.summary ?? '',
          whyVisit: '',
          description: t.summary ? [t.summary] : [],
          highlights: [],
          activities: [],
          nearby: [],
          tips: [],
          bestSeason: '',
          suggestedDuration: t.duration ?? 'Flexible',
          visitMinutes: 120,
          officialUrl: t.officialUrl ?? null,
          officialLabel: t.officialLabel ?? null,
          combos: [],
          bookingType: 'day_trip',
          startingPriceCents: t.startingPriceCents,
          featured: t.isFeatured,
        },
        t.content,
      ),
    )
  return [...merged, ...extras]
}

/**
 * Same idea for ready-made experiences: an admin record can hide, feature,
 * price or fully rewrite a built-in experience, or add a new one.
 */
export function mergeExperiences(base: Experience[], managed: ApiExperience[]): Experience[] {
  const bySlug = new Map(managed.map((e) => [e.slug, e]))
  const fromData = (e: ApiExperience, fallback?: Experience): Experience => {
    const d = e.data ?? {}
    const days = d.days?.length ? d.days.map((day) => ({ title: day.title, summary: day.summary ?? null, stops: day.stops })) : (fallback?.days ?? [])
    const minDays = d.minDays ?? fallback?.minDays ?? Math.max(1, days.length)
    return {
      slug: e.slug,
      name: text(e.name, fallback?.name ?? e.slug),
      lengthLabel: text(d.lengthLabel, fallback?.lengthLabel ?? (minDays > 1 ? `${minDays} days` : 'Full day')),
      bookingType: fallback?.bookingType ?? (minDays >= 3 ? 'three_day' : minDays === 2 ? 'two_day' : 'day_trip'),
      durationType: d.durationType ?? fallback?.durationType,
      minDays,
      maxDays: d.maxDays ?? fallback?.maxDays ?? minDays,
      summary: text(d.summary, fallback?.summary ?? ''),
      description: nonEmpty(d.description, fallback?.description ?? []),
      photoFrom: fallback?.photoFrom ?? '',
      photoUrl: d.imageUrl ?? fallback?.photoUrl ?? null,
      photoAlt: d.imageAlt ?? fallback?.photoAlt ?? null,
      days,
      goodToKnow: nonEmpty(d.goodToKnow, fallback?.goodToKnow ?? []),
      featured: e.isFeatured,
      startingPriceCents: e.startingPriceCents ?? fallback?.startingPriceCents ?? null,
    }
  }
  const out: Experience[] = []
  for (const x of base) {
    const e = bySlug.get(x.slug)
    if (!e) out.push(x)
    else if (e.isActive) out.push(fromData(e, x))
  }
  const known = new Set(base.map((x) => x.slug))
  for (const e of [...managed].sort((a, b) => a.sortOrder - b.sortOrder)) {
    if (e.isActive && !known.has(e.slug) && e.data?.days?.length) out.push(fromData(e))
  }
  return out
}

export function formatPrice(cents: number): string {
  return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: cents % 100 === 0 ? 0 : 2 }).format(cents / 100)
}
