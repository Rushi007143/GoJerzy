import { useEffect, useState } from 'react'
import { Button } from '../../components/ui/Button'
import type { Pricing } from '../adminApi'
import { useAuth } from '../auth'
import { AdminCard, ErrorNote, Loading, centsToDollars, dollarsToCents, linesToList, listToLines } from '../ui'

type LocalCents =
  'baseFareCents' | 'minimumFareCents' | 'perMileCents' | 'perMinuteCents' | 'waitingPerMinuteCents' | 'extraStopCents' | 'longDistancePerMileCents'
type TourCents =
  | 'halfDayCents'
  | 'fullDayCents'
  | 'twoDayCents'
  | 'threeDayCents'
  | 'airportTransferFromCents'
  | 'pointToPointFromCents'
  | 'additionalHourCents'
  | 'additionalMileCents'
  | 'additionalStopCents'

const LOCAL_FIELDS: { key: LocalCents; label: string }[] = [
  { key: 'baseFareCents', label: 'Base fare' },
  { key: 'minimumFareCents', label: 'Minimum fare' },
  { key: 'perMileCents', label: 'Per mile' },
  { key: 'perMinuteCents', label: 'Per minute of driving' },
  { key: 'waitingPerMinuteCents', label: 'Waiting, per minute' },
  { key: 'extraStopCents', label: 'Each extra stop' },
  { key: 'longDistancePerMileCents', label: 'Per mile beyond the long-distance threshold' },
]
const TOUR_FIELDS: { key: TourCents; label: string }[] = [
  { key: 'halfDayCents', label: 'Half-day private SUV experience' },
  { key: 'fullDayCents', label: 'Full-day private SUV experience' },
  { key: 'twoDayCents', label: 'Two-day private journey' },
  { key: 'threeDayCents', label: 'Three-day private journey' },
  { key: 'airportTransferFromCents', label: 'Airport transfers from' },
  { key: 'pointToPointFromCents', label: 'Point-to-point rides from' },
  { key: 'additionalHourCents', label: 'Additional hour' },
  { key: 'additionalMileCents', label: 'Additional mile' },
  { key: 'additionalStopCents', label: 'Additional stop' },
]

export default function PricingPage() {
  const { api, handleError } = useAuth()
  const [p, setP] = useState<Pricing | null>(null)
  const [money, setMoney] = useState<Record<string, string>>({})
  const [error, setError] = useState('')
  const [saved, setSaved] = useState('')
  const [busy, setBusy] = useState(false)

  const hydrate = (x: Pricing) => {
    setP(x)
    setMoney({
      ...Object.fromEntries(LOCAL_FIELDS.map((f) => [`local.${f.key}`, centsToDollars(x.local[f.key])])),
      ...Object.fromEntries(TOUR_FIELDS.map((f) => [`tours.${f.key}`, centsToDollars(x.tours[f.key])])),
    })
  }
  useEffect(() => {
    api
      ?.pricing()
      .then(hydrate)
      .catch((e) => setError(handleError(e)))
  }, [api, handleError])

  if (!p) return error ? <ErrorNote message={error} /> : <Loading />

  const save = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    setSaved('')
    const bad = Object.entries(money).find(([, v]) => v.trim() && dollarsToCents(v) === null)
    if (bad) return setError('Prices must be numbers (in dollars), or blank.')
    const next: Pricing = {
      ...p,
      local: { ...p.local, ...Object.fromEntries(LOCAL_FIELDS.map((f) => [f.key, dollarsToCents(money[`local.${f.key}`] ?? '')])) },
      tours: { ...p.tours, ...Object.fromEntries(TOUR_FIELDS.map((f) => [f.key, dollarsToCents(money[`tours.${f.key}`] ?? '')])) },
    }
    setBusy(true)
    try {
      hydrate(await api!.savePricing(next))
      setSaved('Pricing saved.')
    } catch (err) {
      setError(handleError(err))
    } finally {
      setBusy(false)
    }
  }

  const moneyInput = (key: string, label: string) => (
    <label key={key} className="text-sm">
      <span className="field-label">{label}</span>
      <span className="relative block">
        <span className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-ink-faint">$</span>
        <input
          inputMode="decimal"
          className="field-input pl-7"
          value={money[key] ?? ''}
          onChange={(e) => setMoney((m) => ({ ...m, [key]: e.target.value }))}
          placeholder="Not set"
        />
      </span>
    </label>
  )

  return (
    <form onSubmit={save} className="space-y-6">
      <div>
        <h1 className="text-3xl">Pricing</h1>
        <p className="mt-1 max-w-2xl text-ink-soft">
          Nothing here is shown until you set it and switch it on. Until then the website says “Request Your Fare” for local rides and “Request a Custom Quote”
          for trips.
        </p>
      </div>

      <AdminCard title="Local rides">
        <label className="mb-5 flex items-start gap-3 rounded-xl bg-pavement p-4">
          <input
            type="checkbox"
            className="mt-1 h-5 w-5 accent-navy-900"
            checked={p.local.showEstimate}
            onChange={(e) => setP({ ...p, local: { ...p.local, showEstimate: e.target.checked } })}
          />
          <span>
            <span className="font-extrabold">Show fare estimates on the local rides form</span>
            <span className="block text-sm text-ink-soft">
              Needs Google Maps for the route distance, plus at least a base fare or per-mile rate. Shown as a range; you still confirm every fare.
            </span>
          </span>
        </label>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {LOCAL_FIELDS.map((f) => moneyInput(`local.${f.key}`, f.label))}
          <label className="text-sm">
            <span className="field-label">Long-distance threshold (miles)</span>
            <input
              type="number"
              min={1}
              className="field-input"
              value={p.local.longDistanceMiles ?? ''}
              onChange={(e) => setP({ ...p, local: { ...p.local, longDistanceMiles: e.target.value ? Number(e.target.value) : null } })}
              placeholder="Not set"
            />
          </label>
          <label className="text-sm">
            <span className="field-label">Night surcharge (%)</span>
            <input
              type="number"
              min={0}
              max={200}
              className="field-input"
              value={p.local.nightSurchargePercent ?? ''}
              onChange={(e) => setP({ ...p, local: { ...p.local, nightSurchargePercent: e.target.value ? Number(e.target.value) : null } })}
              placeholder="Not set"
            />
          </label>
          <div className="grid grid-cols-2 gap-2">
            <label className="text-sm">
              <span className="field-label">Night from</span>
              <input
                type="time"
                className="field-input"
                value={p.local.nightStart}
                onChange={(e) => setP({ ...p, local: { ...p.local, nightStart: e.target.value } })}
              />
            </label>
            <label className="text-sm">
              <span className="field-label">until</span>
              <input
                type="time"
                className="field-input"
                value={p.local.nightEnd}
                onChange={(e) => setP({ ...p, local: { ...p.local, nightEnd: e.target.value } })}
              />
            </label>
          </div>
          <label className="text-sm sm:col-span-2 lg:col-span-3">
            <span className="field-label">Special trip pricing note (internal)</span>
            <input
              className="field-input"
              value={p.local.specialTripNote}
              onChange={(e) => setP({ ...p, local: { ...p.local, specialTripNote: e.target.value } })}
              placeholder="e.g. Event nights priced individually"
            />
          </label>
        </div>
      </AdminCard>

      <AdminCard title="Private travel, airport and point-to-point">
        <label className="mb-5 flex items-start gap-3 rounded-xl bg-pavement p-4">
          <input
            type="checkbox"
            className="mt-1 h-5 w-5 accent-navy-900"
            checked={p.tours.showPrices}
            onChange={(e) => setP({ ...p, tours: { ...p.tours, showPrices: e.target.checked } })}
          />
          <span>
            <span className="font-extrabold">Show these “from” prices on the website</span>
            <span className="block text-sm text-ink-soft">When off, every option shows “Request a Custom Quote”.</span>
          </span>
        </label>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{TOUR_FIELDS.map((f) => moneyInput(`tours.${f.key}`, f.label))}</div>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <label className="text-sm">
            <span className="field-label">Custom itinerary note (shown on the tours page)</span>
            <textarea
              rows={2}
              className="field-input"
              value={p.tours.customNote}
              onChange={(e) => setP({ ...p, tours: { ...p.tours, customNote: e.target.value } })}
            />
          </label>
          <label className="text-sm">
            <span className="field-label">Special destination requests note</span>
            <textarea
              rows={2}
              className="field-input"
              value={p.tours.specialDestinationNote}
              onChange={(e) => setP({ ...p, tours: { ...p.tours, specialDestinationNote: e.target.value } })}
            />
          </label>
        </div>
      </AdminCard>

      <AdminCard title="What’s included">
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="text-sm">
            <span className="field-label">Usually included (one per line)</span>
            <textarea
              rows={5}
              className="field-input"
              value={listToLines(p.inclusions)}
              onChange={(e) => setP({ ...p, inclusions: linesToList(e.target.value) })}
              placeholder="e.g. Private SUV and driver-host"
            />
          </label>
          <label className="text-sm">
            <span className="field-label">Not included (one per line)</span>
            <textarea
              rows={5}
              className="field-input"
              value={listToLines(p.exclusions)}
              onChange={(e) => setP({ ...p, exclusions: linesToList(e.target.value) })}
              placeholder="e.g. Parking, tolls, attraction tickets, meals"
            />
          </label>
        </div>
        <p className="mt-2 text-sm text-ink-soft">Shown on the tours page and pre-filled into new quotes.</p>
      </AdminCard>

      {error && <ErrorNote message={error} />}
      {saved && (
        <p role="status" className="font-bold text-success">
          {saved}
        </p>
      )}
      <Button type="submit" disabled={busy}>
        {busy ? 'Saving…' : 'Save pricing'}
      </Button>
    </form>
  )
}
