import { Plus } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Button } from '../../components/ui/Button'
import { destinations, regionLabels, type Region } from '../../content/destinations'
import type { ApiTour } from '../../lib/api'
import { formatPrice } from '../../lib/tours'
import type { TourInput } from '../adminApi'
import { useAuth } from '../auth'
import { AdminCard, ErrorNote, Loading } from '../ui'

const blank: TourInput = {
  slug: '',
  name: '',
  region: 'new-york',
  summary: null,
  duration: null,
  startingPriceCents: null,
  priceNote: null,
  imageUrl: null,
  isActive: true,
  isFeatured: false,
  sortOrder: 0,
}

export default function ToursAdminPage() {
  const { api, handleError } = useAuth()
  const [tours, setTours] = useState<ApiTour[] | null>(null)
  const [editing, setEditing] = useState<number | 'new' | null>(null)
  const [error, setError] = useState('')

  const load = () => {
    api
      ?.tours()
      .then((r) => setTours(r.tours))
      .catch((e) => setError(handleError(e)))
  }
  useEffect(load, [api])

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-3xl">Tours</h1>
          <p className="mt-1 max-w-2xl text-ink-soft">
            Set starting prices, hide or feature destinations, or add new tours. Built-in destinations keep their full page content; fields left blank use the
            website defaults.
          </p>
        </div>
        <Button onClick={() => setEditing('new')} icon={<Plus className="h-4 w-4" aria-hidden="true" />}>
          Add tour
        </Button>
      </div>
      {error && <ErrorNote message={error} />}
      {editing === 'new' && (
        <TourForm
          initial={blank}
          onCancel={() => setEditing(null)}
          onSave={async (t) => {
            await api!.createTour(t)
            setEditing(null)
            load()
          }}
        />
      )}
      {!tours && !error && <Loading />}
      <ul className="space-y-3">
        {tours?.map((t) => (
          <li key={t.id}>
            {editing === t.id ? (
              <TourForm
                initial={t}
                onCancel={() => setEditing(null)}
                onSave={async (input) => {
                  await api!.updateTour(t.id, input)
                  setEditing(null)
                  load()
                }}
                onDelete={async () => {
                  await api!.deleteTour(t.id)
                  setEditing(null)
                  load()
                }}
              />
            ) : (
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-white p-4 ring-1 ring-line">
                <div>
                  <p className="font-extrabold text-navy-900">
                    {t.name} {!t.isActive && <span className="ml-1 rounded-full bg-zinc-200 px-2 py-0.5 text-xs text-zinc-700">Hidden</span>}
                    {t.isFeatured && <span className="ml-1 rounded-full bg-sky-200 px-2 py-0.5 text-xs text-navy-900">Featured</span>}
                  </p>
                  <p className="text-sm text-ink-soft">
                    /tours/{t.slug} — {regionLabels[t.region]}
                    {t.startingPriceCents !== null ? ` — from ${formatPrice(t.startingPriceCents)}` : ' — no price shown'}
                  </p>
                </div>
                <Button size="sm" variant="outline" onClick={() => setEditing(t.id)}>
                  Edit
                </Button>
              </div>
            )}
          </li>
        ))}
      </ul>
    </div>
  )
}

function TourForm({
  initial,
  onSave,
  onCancel,
  onDelete,
}: {
  initial: TourInput
  onSave: (t: TourInput) => Promise<void>
  onCancel: () => void
  onDelete?: () => Promise<void>
}) {
  const { handleError } = useAuth()
  const [t, setT] = useState<TourInput>(initial)
  const [price, setPrice] = useState(initial.startingPriceCents !== null ? (initial.startingPriceCents / 100).toString() : '')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [confirmDelete, setConfirmDelete] = useState(false)
  const builtIn = destinations.some((d) => d.slug === t.slug)
  const set = <K extends keyof TourInput>(k: K, v: TourInput[K]) => setT((x) => ({ ...x, [k]: v }))
  const text = (v: string) => (v.trim() ? v : null)

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    const p = price.trim()
    if (p && !/^\d+(\.\d{1,2})?$/.test(p)) return setError('Enter the starting price as a number, e.g. 250 or 249.99.')
    setBusy(true)
    try {
      await onSave({ ...t, startingPriceCents: p ? Math.round(Number(p) * 100) : null })
    } catch (err) {
      setError(handleError(err))
      setBusy(false)
    }
  }

  return (
    <AdminCard>
      <form onSubmit={submit} className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className="field-label" htmlFor="t-name">
            Name
          </label>
          <input id="t-name" required value={t.name} onChange={(e) => set('name', e.target.value)} className="field-input" />
        </div>
        <div>
          <label className="field-label" htmlFor="t-slug">
            Web address (slug)
          </label>
          <input
            id="t-slug"
            required
            pattern="[a-z0-9]+(-[a-z0-9]+)*"
            value={t.slug}
            onChange={(e) => set('slug', e.target.value.toLowerCase())}
            className="field-input"
            aria-describedby="t-slug-hint"
          />
          <p id="t-slug-hint" className="field-hint">
            Lowercase words joined by hyphens.{builtIn ? ' Matches a built-in destination page.' : ''}
          </p>
        </div>
        <div>
          <label className="field-label" htmlFor="t-region">
            Region
          </label>
          <select id="t-region" value={t.region} onChange={(e) => set('region', e.target.value as Region)} className="field-input">
            {(Object.keys(regionLabels) as Region[]).map((r) => (
              <option key={r} value={r}>
                {regionLabels[r]}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="field-label" htmlFor="t-duration">
            Suggested duration
          </label>
          <input
            id="t-duration"
            value={t.duration ?? ''}
            onChange={(e) => set('duration', text(e.target.value))}
            placeholder="e.g. Half day"
            className="field-input"
          />
        </div>
        <div className="sm:col-span-2">
          <label className="field-label" htmlFor="t-summary">
            Summary
          </label>
          <textarea id="t-summary" rows={2} value={t.summary ?? ''} onChange={(e) => set('summary', text(e.target.value))} className="field-input" />
        </div>
        <div>
          <label className="field-label" htmlFor="t-price">
            Starting price (USD)
          </label>
          <input
            id="t-price"
            inputMode="decimal"
            value={price}
            onChange={(e) => setPrice(e.target.value)}
            placeholder="Leave blank to hide"
            className="field-input"
          />
        </div>
        <div>
          <label className="field-label" htmlFor="t-image">
            Image URL
          </label>
          <input
            id="t-image"
            type="url"
            value={t.imageUrl ?? ''}
            onChange={(e) => set('imageUrl', text(e.target.value))}
            placeholder="https://…"
            className="field-input"
          />
        </div>
        <div>
          <label className="field-label" htmlFor="t-sort">
            Sort order
          </label>
          <input id="t-sort" type="number" value={t.sortOrder} onChange={(e) => set('sortOrder', Number(e.target.value) || 0)} className="field-input" />
        </div>
        <div className="flex items-end gap-6 pb-3">
          <label className="inline-flex items-center gap-2 font-bold">
            <input type="checkbox" checked={t.isActive} onChange={(e) => set('isActive', e.target.checked)} className="h-4 w-4 accent-navy-900" /> Visible on
            site
          </label>
          <label className="inline-flex items-center gap-2 font-bold">
            <input type="checkbox" checked={t.isFeatured} onChange={(e) => set('isFeatured', e.target.checked)} className="h-4 w-4 accent-navy-900" /> Featured
          </label>
        </div>
        {error && (
          <div className="sm:col-span-2">
            <ErrorNote message={error} />
          </div>
        )}
        <div className="flex flex-wrap items-center gap-2 sm:col-span-2">
          <Button type="submit" disabled={busy}>
            {busy ? 'Saving…' : 'Save tour'}
          </Button>
          <Button variant="ghost" onClick={onCancel}>
            Cancel
          </Button>
          {onDelete &&
            (confirmDelete ? (
              <span className="ml-auto flex items-center gap-2">
                <span className="text-sm font-bold text-danger">Delete this tour?</span>
                <Button size="sm" variant="secondary" onClick={() => onDelete().catch((err) => setError(handleError(err)))}>
                  Yes, delete
                </Button>
                <Button size="sm" variant="ghost" onClick={() => setConfirmDelete(false)}>
                  Keep
                </Button>
              </span>
            ) : (
              <Button size="sm" variant="ghost" className="ml-auto text-danger" onClick={() => setConfirmDelete(true)}>
                Delete
              </Button>
            ))}
        </div>
      </form>
    </AdminCard>
  )
}
