import { useEffect, useState } from 'react'
import { Button } from '../../components/ui/Button'
import type { Operations } from '../adminApi'
import { useAuth } from '../auth'
import { AdminCard, ErrorNote, ImageField, Loading, linesToList, listToLines } from '../ui'

const num = (v: string, fallback: number) => (v.trim() === '' || !Number.isFinite(Number(v)) ? fallback : Number(v))

export default function VehiclePage() {
  const { api, handleError } = useAuth()
  const [o, setO] = useState<Operations | null>(null)
  const [error, setError] = useState('')
  const [saved, setSaved] = useState('')
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    api
      ?.operations()
      .then(setO)
      .catch((e) => setError(handleError(e)))
  }, [api, handleError])
  if (!o) return error ? <ErrorNote message={error} /> : <Loading />

  const v = o.vehicle
  const a = o.availability
  const area = o.serviceArea
  const setV = (patch: Partial<Operations['vehicle']>) => setO({ ...o, vehicle: { ...v, ...patch } })
  const setA = (patch: Partial<Operations['availability']>) => setO({ ...o, availability: { ...a, ...patch } })
  const setArea = (patch: Partial<Operations['serviceArea']>) => setO({ ...o, serviceArea: { ...area, ...patch } })

  const save = async (e: React.FormEvent) => {
    e.preventDefault()
    setBusy(true)
    setError('')
    setSaved('')
    try {
      setO(await api!.saveOperations(o))
      setSaved('Saved.')
    } catch (err) {
      setError(handleError(err))
    } finally {
      setBusy(false)
    }
  }

  const n = (label: string, value: number, onChange: (x: number) => void, hint?: string, step = 1) => (
    <label className="text-sm">
      <span className="field-label">{label}</span>
      <input type="number" step={step} className="field-input" value={value} onChange={(e) => onChange(num(e.target.value, value))} />
      {hint && <span className="field-hint block">{hint}</span>}
    </label>
  )

  return (
    <form onSubmit={save} className="space-y-6">
      <div>
        <h1 className="text-3xl">Vehicle & availability</h1>
        <p className="mt-1 max-w-2xl text-ink-soft">
          Details of your one SUV, the rules the shared calendar uses, and where you operate. Leave capacity blank until confirmed — the site never guesses.
        </p>
      </div>

      <AdminCard title="Your SUV">
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="text-sm">
            <span className="field-label">Name shown on the site</span>
            <input className="field-input" value={v.name} onChange={(e) => setV({ name: e.target.value })} />
          </label>
          <div className="grid grid-cols-2 gap-3">
            <label className="text-sm">
              <span className="field-label">Passenger seats</span>
              <input
                type="number"
                min={1}
                max={15}
                className="field-input"
                value={v.seats ?? ''}
                onChange={(e) => setV({ seats: e.target.value ? Number(e.target.value) : null })}
                placeholder="Not confirmed"
              />
            </label>
            <label className="text-sm">
              <span className="field-label">Large bags</span>
              <input
                type="number"
                min={0}
                max={20}
                className="field-input"
                value={v.bags ?? ''}
                onChange={(e) => setV({ bags: e.target.value ? Number(e.target.value) : null })}
                placeholder="Not confirmed"
              />
            </label>
          </div>
          <label className="text-sm sm:col-span-2">
            <span className="field-label">Description</span>
            <textarea
              rows={3}
              className="field-input"
              value={v.description}
              onChange={(e) => setV({ description: e.target.value })}
              placeholder="What makes the ride comfortable — only things you can confirm."
            />
          </label>
          <label className="text-sm">
            <span className="field-label">Amenities (one per line)</span>
            <textarea
              rows={4}
              className="field-input"
              value={listToLines(v.amenities)}
              onChange={(e) => setV({ amenities: linesToList(e.target.value) })}
              placeholder="e.g. Phone chargers"
            />
          </label>
          <label className="text-sm">
            <span className="field-label">Child seats</span>
            <textarea
              rows={4}
              className="field-input"
              value={v.childSeats}
              onChange={(e) => setV({ childSeats: e.target.value })}
              placeholder="e.g. One booster seat available on request"
            />
          </label>
          <div className="sm:col-span-2">
            <ImageField
              id="v-photo"
              label="Photo of your SUV"
              value={v.photoUrl}
              onChange={(url) => setV({ photoUrl: url })}
              upload={(f) => api!.upload(f)}
              hint="Use a real photo of your vehicle. Until then the site shows a simple illustration."
            />
          </div>
          <label className="text-sm sm:col-span-2">
            <span className="field-label">Photo description (alt text)</span>
            <input className="field-input" value={v.photoAlt} onChange={(e) => setV({ photoAlt: e.target.value })} />
          </label>
        </div>
      </AdminCard>

      <AdminCard title="Shared calendar rules">
        <p className="mb-4 text-sm text-ink-soft">
          Used to estimate how long each request needs the SUV. You can adjust any booking’s times before confirming it.
        </p>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {n('Buffer before and after (minutes)', a.bufferMinutes, (x) => setA({ bufferMinutes: x }), 'Travel to pickup and back.')}
          {n('Local ride without a route (minutes)', a.localRideMinutes, (x) => setA({ localRideMinutes: x }))}
          {n('Airport transfer without a route (minutes)', a.airportTransferMinutes, (x) => setA({ airportTransferMinutes: x }))}
          {n('Extra time per added stop (minutes)', a.extraStopMinutes, (x) => setA({ extraStopMinutes: x }))}
          {n('Half day (hours)', a.halfDayHours, (x) => setA({ halfDayHours: x }), undefined, 0.5)}
          {n('Full day (hours)', a.fullDayHours, (x) => setA({ fullDayHours: x }), undefined, 0.5)}
          <label className="text-sm">
            <span className="field-label">Multi-day trips end by</span>
            <input type="time" className="field-input" value={a.multiDayEndTime} onChange={(e) => setA({ multiDayEndTime: e.target.value })} />
            <span className="field-hint block">On the last day.</span>
          </label>
          {n('Driver rest after multi-day trips (hours)', a.restAfterMultiDayHours, (x) => setA({ restAfterMultiDayHours: x }), undefined, 0.5)}
          {n('Maximum driving hours per day', a.maxHoursPerDay, (x) => setA({ maxHoursPerDay: x }), undefined, 0.5)}
        </div>
        <label className="mt-5 flex items-start gap-3 rounded-xl bg-pavement p-4">
          <input
            type="checkbox"
            className="mt-1 h-5 w-5 accent-navy-900"
            checked={a.showPublicAvailability}
            onChange={(e) => setA({ showPublicAvailability: e.target.checked })}
          />
          <span>
            <span className="font-extrabold">Show busy times on booking forms</span>
            <span className="block text-sm text-ink-soft">
              Customers see when the SUV is already reserved (times only, never who). Requests are always checked by the server either way.
            </span>
          </span>
        </label>
      </AdminCard>

      <AdminCard title="Service area">
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="text-sm sm:col-span-2">
            <span className="field-label">Summary shown on the local rides page</span>
            <textarea
              rows={2}
              className="field-input"
              value={area.summary}
              onChange={(e) => setArea({ summary: e.target.value })}
              placeholder="e.g. Hudson County and nearby towns; longer trips on request."
            />
          </label>
          <label className="text-sm">
            <span className="field-label">Towns you serve (one per line)</span>
            <textarea rows={5} className="field-input" value={listToLines(area.towns)} onChange={(e) => setArea({ towns: linesToList(e.target.value) })} />
          </label>
          <div className="grid content-start gap-3">
            <label className="text-sm">
              <span className="field-label">Starting point name</span>
              <input className="field-input" value={area.startingPointName} onChange={(e) => setArea({ startingPointName: e.target.value })} />
            </label>
            <div className="grid grid-cols-2 gap-3">
              <label className="text-sm">
                <span className="field-label">Latitude</span>
                <input
                  inputMode="decimal"
                  className="field-input"
                  value={area.startingPointLat}
                  onChange={(e) => setArea({ startingPointLat: num(e.target.value, area.startingPointLat) })}
                />
              </label>
              <label className="text-sm">
                <span className="field-label">Longitude</span>
                <input
                  inputMode="decimal"
                  className="field-input"
                  value={area.startingPointLng}
                  onChange={(e) => setArea({ startingPointLng: num(e.target.value, area.startingPointLng) })}
                />
              </label>
            </div>
            <p className="field-hint">Used for distances on destination pages and as the trip planner’s default start.</p>
          </div>
        </div>
      </AdminCard>

      {error && <ErrorNote message={error} />}
      {saved && (
        <p role="status" className="font-bold text-success">
          {saved}
        </p>
      )}
      <Button type="submit" disabled={busy}>
        {busy ? 'Saving…' : 'Save'}
      </Button>
    </form>
  )
}
