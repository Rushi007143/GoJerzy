import { Plus } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Button } from '../../components/ui/Button'
import { destinations, regionLabels, regionOrder, type Destination, type Region } from '../../content/destinations'
import { interests } from '../../content/interests'
import type { ApiTour, DestinationContent } from '../../lib/api'
import { formatPrice } from '../../lib/tours'
import type { TourInput } from '../adminApi'
import { useAuth } from '../auth'
import { AdminCard, ErrorNote, ImageField, Loading, linesToList, listToLines } from '../ui'

const blank: TourInput = {
  slug: '',
  name: '',
  region: 'new-jersey',
  summary: null,
  duration: null,
  startingPriceCents: null,
  priceNote: null,
  imageUrl: null,
  isActive: true,
  isFeatured: false,
  sortOrder: 500,
  categories: [],
  location: null,
  latitude: null,
  longitude: null,
  officialUrl: null,
  officialLabel: null,
  imageAlt: null,
  content: {},
}

/** Destinations (stored in the API as "tours" for backward compatibility). */
export default function ToursAdminPage() {
  const { api, handleError } = useAuth()
  const [tours, setTours] = useState<ApiTour[] | null>(null)
  const [editing, setEditing] = useState<number | 'new' | null>(null)
  const [region, setRegion] = useState<Region | 'all'>('all')
  const [error, setError] = useState('')

  const load = () => {
    api
      ?.tours()
      .then((r) => setTours(r.tours))
      .catch((e) => setError(handleError(e)))
  }
  useEffect(load, [api])

  const shown = tours?.filter((t) => region === 'all' || t.region === region)

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-3xl">Destinations</h1>
          <p className="mt-1 max-w-2xl text-ink-soft">
            Edit photos, descriptions, locations and official links, hide or feature destinations, set prices, or add new ones. Built-in destinations show the
            website text in grey — leave a field blank to keep it.
          </p>
        </div>
        <Button onClick={() => setEditing('new')} icon={<Plus className="h-4 w-4" aria-hidden="true" />}>
          Add destination
        </Button>
      </div>
      <div className="flex flex-wrap gap-2">
        {(['all', ...regionOrder] as const).map((r) => (
          <button
            key={r}
            type="button"
            aria-pressed={region === r}
            onClick={() => setRegion(r)}
            className={`rounded-full px-4 py-1.5 text-sm font-extrabold ${region === r ? 'bg-navy-900 text-white' : 'bg-white ring-1 ring-line'}`}
          >
            {r === 'all' ? 'All' : regionLabels[r]}
          </button>
        ))}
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
        {shown?.map((t) => (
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
                <div className="flex items-center gap-3">
                  {t.imageUrl && <img src={t.imageUrl} alt="" className="h-12 w-16 rounded-lg object-cover" />}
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

const CONTENT_LISTS: { key: keyof DestinationContent; label: string; from: (d: Destination) => string[] }[] = [
  { key: 'highlights', label: 'Highlights', from: (d) => d.highlights },
  { key: 'activities', label: 'Activities and experiences', from: (d) => d.activities },
  { key: 'tips', label: 'Planning tips', from: (d) => d.tips },
  { key: 'nearby', label: 'Nearby destinations (slugs)', from: (d) => d.nearby },
  { key: 'combos', label: 'Combines well with (slugs)', from: (d) => d.combos },
]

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
  const { api, handleError } = useAuth()
  const [t, setT] = useState<TourInput>({ ...blank, ...initial, content: initial.content ?? {} })
  const [price, setPrice] = useState(initial.startingPriceCents !== null ? (initial.startingPriceCents / 100).toString() : '')
  const [lat, setLat] = useState(initial.latitude?.toString() ?? '')
  const [lng, setLng] = useState(initial.longitude?.toString() ?? '')
  const [lists, setLists] = useState<Record<string, string>>(() =>
    Object.fromEntries(CONTENT_LISTS.map((l) => [l.key, listToLines((initial.content?.[l.key] as string[] | undefined) ?? [])])),
  )
  const [description, setDescription] = useState((initial.content?.description ?? []).join('\n\n'))
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [confirmDelete, setConfirmDelete] = useState(false)
  const builtIn = destinations.find((d) => d.slug === t.slug)
  const set = <K extends keyof TourInput>(k: K, v: TourInput[K]) => setT((x) => ({ ...x, [k]: v }))
  const setContent = <K extends keyof DestinationContent>(k: K, v: DestinationContent[K]) => setT((x) => ({ ...x, content: { ...x.content, [k]: v } }))
  const text = (v: string) => (v.trim() ? v : null)

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    const p = price.trim()
    if (p && !/^\d+(\.\d{1,2})?$/.test(p)) return setError('Enter the starting price as a number, e.g. 250 or 249.99.')
    const la = lat.trim() ? Number(lat) : null
    const lo = lng.trim() ? Number(lng) : null
    if ((la !== null && (!Number.isFinite(la) || Math.abs(la) > 90)) || (lo !== null && (!Number.isFinite(lo) || Math.abs(lo) > 180)))
      return setError('Check the latitude and longitude.')
    const content: DestinationContent = {
      ...t.content,
      description: description
        .split(/\n\s*\n/)
        .map((x) => x.trim())
        .filter(Boolean),
      ...Object.fromEntries(CONTENT_LISTS.map((l) => [l.key, linesToList(lists[l.key] ?? '')])),
    }
    setBusy(true)
    try {
      await onSave({ ...t, startingPriceCents: p ? Math.round(Number(p) * 100) : null, latitude: la, longitude: lo, content })
    } catch (err) {
      setError(handleError(err))
      setBusy(false)
    }
  }

  const ph = (v: string | undefined | null) => (builtIn && v ? v : undefined)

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
            {regionOrder.map((r) => (
              <option key={r} value={r}>
                {regionLabels[r]}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="field-label" htmlFor="t-location">
            Location
          </label>
          <input
            id="t-location"
            value={t.location ?? ''}
            onChange={(e) => set('location', text(e.target.value))}
            placeholder={ph(builtIn?.location) ?? 'e.g. Cape May, NJ'}
            className="field-input"
          />
        </div>
        <fieldset className="sm:col-span-2">
          <legend className="field-label">Categories</legend>
          <div className="flex flex-wrap gap-2">
            {interests.map((i) => {
              const on = (t.categories ?? []).includes(i.id)
              return (
                <label
                  key={i.id}
                  className={`cursor-pointer rounded-full px-3 py-1 text-sm font-bold ring-1 ${on ? 'bg-navy-900 text-white ring-navy-900' : 'ring-line'}`}
                >
                  <input
                    type="checkbox"
                    className="sr-only"
                    checked={on}
                    onChange={() => set('categories', on ? (t.categories ?? []).filter((c) => c !== i.id) : [...(t.categories ?? []), i.id])}
                  />
                  {i.label}
                </label>
              )
            })}
          </div>
          {builtIn && !(t.categories ?? []).length && <p className="field-hint">Website default: {builtIn.categories.join(', ')}</p>}
        </fieldset>
        <div className="sm:col-span-2">
          <label className="field-label" htmlFor="t-summary">
            Card summary
          </label>
          <textarea
            id="t-summary"
            rows={2}
            value={t.summary ?? ''}
            onChange={(e) => set('summary', text(e.target.value))}
            placeholder={ph(builtIn?.summary)}
            className="field-input"
          />
        </div>
        <div className="sm:col-span-2">
          <label className="field-label" htmlFor="t-why">
            Why it’s worth visiting
          </label>
          <input
            id="t-why"
            value={t.content?.whyVisit ?? ''}
            onChange={(e) => setContent('whyVisit', e.target.value)}
            placeholder={ph(builtIn?.whyVisit)}
            className="field-input"
          />
        </div>
        <div className="sm:col-span-2">
          <label className="field-label" htmlFor="t-desc">
            Description <span className="font-normal text-ink-faint">(blank line between paragraphs)</span>
          </label>
          <textarea
            id="t-desc"
            rows={4}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder={ph(builtIn?.description.join('\n\n'))}
            className="field-input"
          />
        </div>
        <div>
          <label className="field-label" htmlFor="t-duration">
            Recommended visit duration
          </label>
          <input
            id="t-duration"
            value={t.duration ?? ''}
            onChange={(e) => set('duration', text(e.target.value))}
            placeholder={ph(builtIn?.suggestedDuration) ?? 'e.g. Half day'}
            className="field-input"
          />
        </div>
        <div>
          <label className="field-label" htmlFor="t-season">
            Best season to visit
          </label>
          <input
            id="t-season"
            value={t.content?.bestSeason ?? ''}
            onChange={(e) => setContent('bestSeason', e.target.value)}
            placeholder={ph(builtIn?.bestSeason)}
            className="field-input"
          />
        </div>
        {CONTENT_LISTS.map((l) => (
          <div key={l.key}>
            <label className="field-label" htmlFor={`t-${l.key}`}>
              {l.label} <span className="font-normal text-ink-faint">(one per line)</span>
            </label>
            <textarea
              id={`t-${l.key}`}
              rows={3}
              value={lists[l.key] ?? ''}
              onChange={(e) => setLists((x) => ({ ...x, [l.key]: e.target.value }))}
              placeholder={builtIn ? listToLines(l.from(builtIn)) : undefined}
              className="field-input"
            />
          </div>
        ))}
        <div>
          <label className="field-label" htmlFor="t-official">
            Official website
          </label>
          <input
            id="t-official"
            type="url"
            value={t.officialUrl ?? ''}
            onChange={(e) => set('officialUrl', text(e.target.value))}
            placeholder={ph(builtIn?.officialUrl) ?? 'https://…'}
            className="field-input"
          />
        </div>
        <div>
          <label className="field-label" htmlFor="t-official-label">
            Website published by
          </label>
          <input
            id="t-official-label"
            value={t.officialLabel ?? ''}
            onChange={(e) => set('officialLabel', text(e.target.value))}
            placeholder={ph(builtIn?.officialLabel) ?? 'e.g. National Park Service'}
            className="field-input"
          />
        </div>
        <div>
          <label className="field-label" htmlFor="t-lat">
            Latitude
          </label>
          <input
            id="t-lat"
            inputMode="decimal"
            value={lat}
            onChange={(e) => setLat(e.target.value)}
            placeholder={builtIn?.lat?.toString()}
            className="field-input"
          />
        </div>
        <div>
          <label className="field-label" htmlFor="t-lng">
            Longitude
          </label>
          <input
            id="t-lng"
            inputMode="decimal"
            value={lng}
            onChange={(e) => setLng(e.target.value)}
            placeholder={builtIn?.lng?.toString()}
            className="field-input"
          />
        </div>
        <div className="sm:col-span-2">
          <ImageField
            id="t-image"
            label="Photo"
            value={t.imageUrl ?? ''}
            onChange={(v) => set('imageUrl', text(v))}
            upload={(f) => api!.upload(f)}
            hint="Use your own photos or free-license images you’re allowed to use. Leave blank to keep the website photo."
          />
        </div>
        <div className="sm:col-span-2">
          <label className="field-label" htmlFor="t-alt">
            Photo description (alt text)
          </label>
          <input
            id="t-alt"
            value={t.imageAlt ?? ''}
            onChange={(e) => set('imageAlt', text(e.target.value))}
            placeholder="Describe what the photo shows"
            className="field-input"
          />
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
          <label className="field-label" htmlFor="t-sort">
            Sort order
          </label>
          <input id="t-sort" type="number" value={t.sortOrder} onChange={(e) => set('sortOrder', Number(e.target.value) || 0)} className="field-input" />
        </div>
        <div className="flex items-end gap-6 pb-3 sm:col-span-2">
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
            {busy ? 'Saving…' : 'Save destination'}
          </Button>
          <Button variant="ghost" onClick={onCancel}>
            Cancel
          </Button>
          {onDelete &&
            (confirmDelete ? (
              <span className="ml-auto flex items-center gap-2">
                <span className="text-sm font-bold text-danger">
                  {builtIn ? 'Remove your edits? The website version will show again.' : 'Delete this destination?'}
                </span>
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
