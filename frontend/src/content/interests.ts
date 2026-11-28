import type { Interest } from '../lib/booking'

export const interests: { id: Interest; label: string; short: string }[] = [
  { id: 'city', label: 'City sightseeing', short: 'City' },
  { id: 'nature', label: 'Nature and mountains', short: 'Nature' },
  { id: 'beach', label: 'Beaches and coastal towns', short: 'Coast' },
  { id: 'history', label: 'Historical places', short: 'History' },
  { id: 'shopping', label: 'Shopping', short: 'Shopping' },
  { id: 'food', label: 'Food and local experiences', short: 'Food' },
  { id: 'family', label: 'Family attractions', short: 'Family' },
  { id: 'photography', label: 'Photography and scenic spots', short: 'Scenic' },
  { id: 'romantic', label: 'Romantic experiences', short: 'Romantic' },
  { id: 'adventure', label: 'Adventure and outdoors', short: 'Outdoors' },
]

export const interestLabel = (id: string) => interests.find((i) => i.id === id)?.label ?? id
export const interestShort = (id: string) => interests.find((i) => i.id === id)?.short ?? id
