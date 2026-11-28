import { ArrowDown, ArrowUp, Plus, Trash2 } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Button } from '../../components/ui/Button'
import { destinations, regionLabels, regionOrder } from '../../content/destinations'
import { experiences as builtIn, type Experience } from '../../content/experiences'
import type { ApiExperience, ExperienceData, ExperienceStopData } from '../../lib/api'
import { formatPrice } from '../../lib/tours'
import type { ExperienceInput } from '../adminApi'
import { useAuth } from '../auth'
import { AdminCard, ErrorNote, ImageField, Loading, centsToDollars, dollarsToCents, linesToList, listToLines } from '../ui'

/** Turns a built-in experience into editable data, so the owner starts from what the website shows. */
const toData = (e: Experience): ExperienceData => ({
  summary: e.summary,
  description: e.description,
  lengthLabel: e.lengthLabel,
  minDays: e.minDays,
  maxDays: e.maxDays,
  durationType: e.durationType ?? null,
  imageUrl: e.photoUrl ?? null,
  imageAlt: e.photoAlt ?? null,
  days: e.days.map((d) => ({ title: d.title, summary: d.summary ?? null, stops: d.stops.map((s) => ({ ...s })) })),
  goodToKnow: e.goodToKnow,
})

export default function ExperiencesAdminPage() {
  const { api, handleError } = useAuth()
  const [list, setList] = useState<ApiExperience[] | null>(null)
  const [editing, setEditing] = useState<number | 'new' | null>(null)
  const [error, setError] = useState('')
  const load = () => {
    api
      ?.experiences()
      .then((r) => setList(r.experiences))
      .catch((e) => setError(handleError(e)))
  }
  useEffect(load, [api])

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-3xl">Experiences</h1>
          <p className="mt-1 max-w-2xl text-ink-soft">
            Ready-made trips shown on the website. Edit the itinerary, photo and text, set a starting price, feature or hide them, or add your own.
          </p>
        </div>
        <Button onClick={() => setEditing('new')} icon={<Plus className="h-4 w-4" aria-hidden="true" />}>
          Add experience
        </Button>
      </div>
      {error && <ErrorNote message={error} />}
      {editing === 'new' && (
        <ExperienceForm
          initial={{
            slug: '',
            name: '',
            isActive: true,
            isFeatured: false,
            sortOrder: 500,
            startingPriceCents: null,
            data: { minDays: 1, maxDays: 1, lengthLabel: 'Full day', days: [{ title: 'Day 1', stops: [] }] },
          }}
          onCancel={() => setEditing(null)}
          onSave={async (e) => {
            await api!.createExperience(e)
            setEditing(null)
            load()
          }}
        />
      )}
      {!list && !error && <Loading />}
      <ul className="space-y-3">
        {list?.map((x) => {
          const base = builtIn.find((b) => b.slug === x.slug)
          return (
            <li key={x.id}>
              {editing === x.id ? (
                <ExperienceForm
                  initial={{ ...x, data: x.data ?? (base ? toData(base) : { days: [] }) }}
                  isBuiltIn={Boolean(base)}
                  onCancel={() => setEditing(null)}
                  onSave={async (e) => {
                    await api!.updateExperience(x.id, e)
                    setEditing(null)
                    load()
                  }}
                  onDelete={async () => {
                    await api!.deleteExperience(x.id)
                    setEditing(null)
                    load()
                  }}
                />
              ) : (
                <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-white p-4 ring-1 ring-line">
                  <div>
                    <p className="font-extrabold text-navy-900">
                      {x.name} {!x.isActive && <span className="ml-1 rounded-full bg-zinc-200 px-2 py-0.5 text-xs text-zinc-700">Hidden</span>}
                      {x.isFeatured && <span className="ml-1 rounded-full bg-sky-200 px-2 py-0.5 text-xs text-navy-900">Featured</span>}
                      {x.data && <span className="ml-1 rounded-full bg-sunset-300 px-2 py-0.5 text-xs text-navy-950">Edited</span>}
                    </p>
                    <p className="text-sm text-ink-soft">
                      /experiences/{x.slug} — {x.data?.lengthLabel ?? base?.lengthLabel ?? ''}
                      {x.startingPriceCents !== null ? ` — from ${formatPrice(x.startingPriceCents)}` : ' — custom quote'}
                    </p>
                  </div>
                  <Button size="sm" variant="outline" onClick={() => setEditing(x.id)}>
                    Edit
                  </Button>
                </div>
              )}
            </li>
          )
        })}
      </ul>
    </div>
  )
}

function ExperienceForm({
  initial,
  isBuiltIn = false,
  onSave,
  onCancel,
  onDelete,
}: {
  initial: ExperienceInput
  isBuiltIn?: boolean
  onSave: (e: ExperienceInput) => Promise<void>
  onCancel: () => void
  onDelete?: () => Promise<void>
}) {
  const { api, handleError } = useAuth()
  const [e, setE] = useState<ExperienceInput>(initial)
  const [d, setD] = useState<ExperienceData>(initial.data ?? { days: [] })
  const [price, setPrice] = useState(centsToDollars(initial.startingPriceCents))
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [confirmDelete, setConfirmDelete] = useState(false)
  const days = d.days ?? []
  const setDay = (i: number, patch: Partial<NonNullable<ExperienceData['days']>[number]>) =>
    setD((x) => ({ ...x, days: (x.days ?? []).map((day, j) => (j === i ? { ...day, ...patch } : day)) }))
  const setStop = (di: number, si: number, patch: Partial<ExperienceStopData>) =>
    setDay(di, { stops: days[di].stops.map((s, j) => (j === si ? { ...s, ...patch } : s)) })
  const moveStop = (di: number, si: number, dir: -1 | 1) => {
    const stops = [...days[di].stops]
    const j = si + dir
    if (j < 0 || j >= stops.length) return
    ;[stops[si], stops[j]] = [stops[j], stops[si]]
    setDay(di, { stops })
  }

  const submit = async (ev: React.FormEvent) => {
    ev.preventDefault()
    setError('')
    if (price.trim() && dollarsToCents(price) === null) return setError('Enter the starting price as a number, or leave it blank.')
    if (!days.length || days.some((x) => !x.title.trim())) return setError('Each day needs a title.')
    setBusy(true)
    try {
      await onSave({
        ...e,
        startingPriceCents: dollarsToCents(price),
        data: {
          ...d,
          description: (d.description ?? []).filter(Boolean),
          days: days.map((x) => ({ ...x, stops: x.stops.filter((s) => s.name.trim()) })),
          minDays: Math.max(1, d.minDays ?? 1),
          maxDays: Math.max(d.minDays ?? 1, d.maxDays ?? d.minDays ?? 1),
        },
      })
    } catch (err) {
      setError(handleError(err))
      setBusy(false)
    }
  }

  return (
    <AdminCard>
      <form onSubmit={submit} className="grid gap-4 sm:grid-cols-2">
        <label>
          <span className="field-label">Name</span>
          <input required className="field-input" value={e.name} onChange={(x) => setE({ ...e, name: x.target.value })} />
        </label>
        <label>
          <span className="field-label">Web address (slug)</span>
          <input
            required
            pattern="[a-z0-9]+(-[a-z0-9]+)*"
            className="field-input"
            value={e.slug}
            disabled={isBuiltIn}
            onChange={(x) => setE({ ...e, slug: x.target.value.toLowerCase() })}
          />
        </label>
        <label className="sm:col-span-2">
          <span className="field-label">Summary</span>
          <textarea rows={2} className="field-input" value={d.summary ?? ''} onChange={(x) => setD({ ...d, summary: x.target.value })} />
        </label>
        <label className="sm:col-span-2">
          <span className="field-label">Description (blank line between paragraphs)</span>
          <textarea
            rows={4}
            className="field-input"
            value={(d.description ?? []).join('\n\n')}
            onChange={(x) =>
              setD({
                ...d,
                description: x.target.value.split(/\n\s*\n/).map((p) => p.trim()),
              })
            }
          />
        </label>
        <label>
          <span className="field-label">Length label</span>
          <input
            className="field-input"
            value={d.lengthLabel ?? ''}
            onChange={(x) => setD({ ...d, lengthLabel: x.target.value })}
            placeholder="e.g. 2 or 3 days"
          />
        </label>
        <div className="grid grid-cols-2 gap-3">
          <label>
            <span className="field-label">Min days</span>
            <input
              type="number"
              min={1}
              max={21}
              className="field-input"
              value={d.minDays ?? 1}
              onChange={(x) => setD({ ...d, minDays: Number(x.target.value) || 1 })}
            />
          </label>
          <label>
            <span className="field-label">Max days</span>
            <input
              type="number"
              min={1}
              max={21}
              className="field-input"
              value={d.maxDays ?? 1}
              onChange={(x) => setD({ ...d, maxDays: Number(x.target.value) || 1 })}
            />
          </label>
        </div>
        <div className="sm:col-span-2">
          <ImageField
            id="x-image"
            label="Photo"
            value={d.imageUrl ?? ''}
            onChange={(v) => setD({ ...d, imageUrl: v || null })}
            upload={(f) => api!.upload(f)}
            hint="Leave blank to use the main destination’s photo."
          />
        </div>
        <label className="sm:col-span-2">
          <span className="field-label">Photo description (alt text)</span>
          <input className="field-input" value={d.imageAlt ?? ''} onChange={(x) => setD({ ...d, imageAlt: x.target.value || null })} />
        </label>

        <fieldset className="space-y-4 sm:col-span-2">
          <legend className="field-label">Itinerary</legend>
          {days.map((day, di) => (
            <div key={di} className="rounded-xl bg-pavement p-4">
              <div className="flex flex-wrap items-end gap-3">
                <label className="flex-1">
                  <span className="text-sm font-bold">Day {di + 1} title</span>
                  <input className="field-input h-10" value={day.title} onChange={(x) => setDay(di, { title: x.target.value })} />
                </label>
                <Button
                  size="sm"
                  variant="ghost"
                  className="text-danger"
                  disabled={days.length < 2}
                  onClick={() => setD({ ...d, days: days.filter((_, j) => j !== di) })}
                >
                  Remove day
                </Button>
              </div>
              <ul className="mt-3 space-y-2">
                {day.stops.map((s, si) => (
                  <li key={si} className="grid gap-2 rounded-lg bg-white p-3 ring-1 ring-line md:grid-cols-[1fr_12rem_6rem_auto]">
                    <input
                      aria-label="Stop name"
                      className="field-input h-10"
                      value={s.name}
                      onChange={(x) => setStop(di, si, { name: x.target.value })}
                      placeholder="Stop name"
                    />
                    <select
                      aria-label="Destination page"
                      className="field-input h-10 py-0"
                      value={s.destinationSlug ?? ''}
                      onChange={(x) => setStop(di, si, { destinationSlug: x.target.value || null })}
                    >
                      <option value="">No destination page</option>
                      {regionOrder.map((r) => (
                        <optgroup key={r} label={regionLabels[r]}>
                          {destinations
                            .filter((x) => x.region === r)
                            .map((x) => (
                              <option key={x.slug} value={x.slug}>
                                {x.name}
                              </option>
                            ))}
                        </optgroup>
                      ))}
                    </select>
                    <input
                      aria-label="Suggested minutes"
                      type="number"
                      min={0}
                      className="field-input h-10"
                      value={s.durationMinutes ?? ''}
                      onChange={(x) => setStop(di, si, { durationMinutes: x.target.value ? Number(x.target.value) : null })}
                      placeholder="Min"
                    />
                    <span className="flex items-center gap-1">
                      <button
                        type="button"
                        aria-label="Move up"
                        className="grid h-9 w-9 place-items-center rounded-full hover:bg-pavement"
                        onClick={() => moveStop(di, si, -1)}
                      >
                        <ArrowUp className="h-4 w-4" aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        aria-label="Move down"
                        className="grid h-9 w-9 place-items-center rounded-full hover:bg-pavement"
                        onClick={() => moveStop(di, si, 1)}
                      >
                        <ArrowDown className="h-4 w-4" aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        aria-label="Remove stop"
                        className="grid h-9 w-9 place-items-center rounded-full text-danger hover:bg-pavement"
                        onClick={() => setDay(di, { stops: day.stops.filter((_, j) => j !== si) })}
                      >
                        <Trash2 className="h-4 w-4" aria-hidden="true" />
                      </button>
                    </span>
                    <input
                      aria-label="Note"
                      className="field-input h-10 md:col-span-2"
                      value={s.note ?? ''}
                      onChange={(x) => setStop(di, si, { note: x.target.value || null })}
                      placeholder="Note (optional)"
                    />
                    <span className="flex flex-wrap items-center gap-3 text-sm md:col-span-2">
                      {(['optional', 'walking', 'ticketed', 'transit'] as const).map((flag) => (
                        <label key={flag} className="inline-flex items-center gap-1.5">
                          <input
                            type="checkbox"
                            className="h-4 w-4 accent-navy-900"
                            checked={Boolean(s[flag])}
                            onChange={(x) => setStop(di, si, { [flag]: x.target.checked })}
                          />
                          {{ optional: 'Optional', walking: 'On foot', ticketed: 'Separate ticket', transit: 'Ferry/transit' }[flag]}
                        </label>
                      ))}
                    </span>
                  </li>
                ))}
              </ul>
              <Button size="sm" variant="outline" className="mt-3" onClick={() => setDay(di, { stops: [...day.stops, { name: '' }] })}>
                Add stop
              </Button>
            </div>
          ))}
          <Button size="sm" variant="outline" onClick={() => setD({ ...d, days: [...days, { title: `Day ${days.length + 1}`, stops: [] }] })}>
            Add day
          </Button>
        </fieldset>

        <label className="sm:col-span-2">
          <span className="field-label">Good to know (one per line)</span>
          <textarea
            rows={3}
            className="field-input"
            value={listToLines(d.goodToKnow)}
            onChange={(x) => setD({ ...d, goodToKnow: linesToList(x.target.value) })}
          />
        </label>
        <label>
          <span className="field-label">Starting price (USD)</span>
          <input
            inputMode="decimal"
            className="field-input"
            value={price}
            onChange={(x) => setPrice(x.target.value)}
            placeholder="Blank shows “Request a Custom Quote”"
          />
        </label>
        <label>
          <span className="field-label">Sort order</span>
          <input type="number" className="field-input" value={e.sortOrder} onChange={(x) => setE({ ...e, sortOrder: Number(x.target.value) || 0 })} />
        </label>
        <div className="flex items-center gap-6 sm:col-span-2">
          <label className="inline-flex items-center gap-2 font-bold">
            <input type="checkbox" className="h-4 w-4 accent-navy-900" checked={e.isActive} onChange={(x) => setE({ ...e, isActive: x.target.checked })} />{' '}
            Visible on site
          </label>
          <label className="inline-flex items-center gap-2 font-bold">
            <input type="checkbox" className="h-4 w-4 accent-navy-900" checked={e.isFeatured} onChange={(x) => setE({ ...e, isFeatured: x.target.checked })} />{' '}
            Featured
          </label>
        </div>
        {error && (
          <div className="sm:col-span-2">
            <ErrorNote message={error} />
          </div>
        )}
        <div className="flex flex-wrap items-center gap-2 sm:col-span-2">
          <Button type="submit" disabled={busy}>
            {busy ? 'Saving…' : 'Save experience'}
          </Button>
          <Button variant="ghost" onClick={onCancel}>
            Cancel
          </Button>
          {isBuiltIn && (
            <Button
              variant="ghost"
              onClick={async () => {
                setBusy(true)
                try {
                  await onSave({ ...e, data: null })
                } catch (err) {
                  setError(handleError(err))
                  setBusy(false)
                }
              }}
            >
              Reset to website version
            </Button>
          )}
          {onDelete &&
            !isBuiltIn &&
            (confirmDelete ? (
              <span className="ml-auto flex items-center gap-2">
                <span className="text-sm font-bold text-danger">Delete this experience?</span>
                <Button size="sm" variant="secondary" onClick={() => onDelete().catch((err) => setError(handleError(err)))}>
                  Yes, delete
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
