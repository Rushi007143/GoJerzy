import type { Pricing } from '../lib/schemas.js'

export interface FareInput {
  distanceMiles: number
  durationMinutes: number
  stops: number
  pickupTime: string | null
}

export interface FareEstimate {
  lowCents: number
  highCents: number
  basisCents: number
  lines: { label: string; cents: number }[]
}

const inNight = (time: string, start: string, end: string) => (start <= end ? time >= start && time < end : time >= start || time < end)

/**
 * Local-ride fare estimate from the owner's configured rates. Returns null
 * unless estimates are switched on and at least a base fare or per-mile rate
 * is set. Shown to customers as a range — the final fare is always confirmed.
 */
export function estimateLocalFare(p: Pricing, input: FareInput): FareEstimate | null {
  const l = p.local
  if (!l.showEstimate || (l.baseFareCents === null && l.perMileCents === null)) return null
  const lines: { label: string; cents: number }[] = []
  if (l.baseFareCents) lines.push({ label: 'Base fare', cents: l.baseFareCents })
  if (l.perMileCents) {
    const threshold = l.longDistanceMiles ?? Infinity
    const regular = Math.min(input.distanceMiles, threshold)
    lines.push({ label: `Distance (${regular.toFixed(1)} mi)`, cents: Math.round(regular * l.perMileCents) })
    const extra = Math.max(0, input.distanceMiles - threshold)
    if (extra > 0)
      lines.push({ label: `Long-distance miles (${extra.toFixed(1)} mi)`, cents: Math.round(extra * (l.longDistancePerMileCents ?? l.perMileCents)) })
  }
  if (l.perMinuteCents) lines.push({ label: `Time (${Math.round(input.durationMinutes)} min)`, cents: Math.round(input.durationMinutes * l.perMinuteCents) })
  if (l.extraStopCents && input.stops > 0) lines.push({ label: `Extra stops (${input.stops})`, cents: input.stops * l.extraStopCents })
  let subtotal = lines.reduce((s, x) => s + x.cents, 0)
  if (l.nightSurchargePercent && input.pickupTime && inNight(input.pickupTime, l.nightStart, l.nightEnd)) {
    const add = Math.round((subtotal * l.nightSurchargePercent) / 100)
    lines.push({ label: `Night-time (${l.nightSurchargePercent}%)`, cents: add })
    subtotal += add
  }
  const basis = Math.max(subtotal, l.minimumFareCents ?? 0)
  if (basis > subtotal) lines.push({ label: 'Minimum fare applies', cents: basis - subtotal })
  const round = (c: number) => Math.round(c / 100) * 100
  return { basisCents: basis, lowCents: round(basis * 0.9), highCents: Math.max(round(basis * 1.1), round(basis * 0.9)), lines }
}
