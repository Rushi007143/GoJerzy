import { ChevronLeft, ChevronRight, Trash2 } from 'lucide-react'
import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { Button } from '../../components/ui/Button'
import { addDays, formatDateLong, formatTime12, nowInNewYork } from '../../lib/booking'
import { cn } from '../../lib/cn'
import { categoryLabels, statusLabels, type ScheduleConflict, type ScheduleEntry } from '../adminApi'
import { useAuth } from '../auth'
import { AdminCard, ErrorNote, Loading } from '../ui'

const BLOCK_KINDS = [
  { id: 'maintenance', label: 'Maintenance' },
  { id: 'personal', label: 'Personal time' },
  { id: 'rest', label: 'Driver rest' },
  { id: 'other', label: 'Other' },
] as const

const monthStart = (date: string) => `${date.slice(0, 7)}-01`
const addMonths = (first: string, n: number) => {
  const [y, m] = first.split('-').map(Number)
  const d = new Date(Date.UTC(y, m - 1 + n, 1, 12))
  return d.toISOString().slice(0, 10)
}
const weekday = (date: string) => new Date(`${date}T12:00:00Z`).getUTCDay()
const t12 = (local: string) => formatTime12(local.slice(11, 16))

/** One calendar for the one SUV: confirmed bookings, open requests and manual blocks. */
export default function CalendarPage() {
  const { api, handleError } = useAuth()
  const today = nowInNewYork().date
  const [month, setMonth] = useState(monthStart(today))
  const [entries, setEntries] = useState<ScheduleEntry[] | null>(null)
  const [error, setError] = useState('')
  const [selected, setSelected] = useState(today)

  const gridStart = addDays(month, -weekday(month))
  const days = useMemo(() => Array.from({ length: 42 }, (_, i) => addDays(gridStart, i)), [gridStart])
  const load = useCallback(() => {
    if (!api) return
    setEntries(null)
    api
      .schedule(days[0], days[41])
      .then((r) => setEntries(r.entries))
      .catch((e) => setError(handleError(e)))
  }, [api, days, handleError])
  useEffect(load, [load])

  const on = (date: string) =>
    (entries ?? []).filter((e) => e.blockedFrom.slice(0, 10) <= date && e.blockedUntil.slice(0, 10) >= date && !(e.blockedUntil === `${date}T00:00`))
  const dayEntries = on(selected)

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl">SUV calendar</h1>
        <p className="mt-1 max-w-2xl text-ink-soft">
          Local rides, trips and airport transfers share this one calendar. Confirmed bookings and blocks hold the SUV; open requests are shown so you can
          compare them.
        </p>
      </div>
      {error && <ErrorNote message={error} />}
      <div className="grid gap-6 xl:grid-cols-[1.6fr_1fr]">
        <AdminCard
          title={new Intl.DateTimeFormat('en-US', { month: 'long', year: 'numeric', timeZone: 'UTC' }).format(new Date(`${month}T12:00:00Z`))}
          action={
            <span className="flex gap-1">
              <button
                type="button"
                className="grid h-9 w-9 place-items-center rounded-full hover:bg-pavement"
                aria-label="Previous month"
                onClick={() => setMonth(addMonths(month, -1))}
              >
                <ChevronLeft className="h-5 w-5" aria-hidden="true" />
              </button>
              <Button size="sm" variant="ghost" onClick={() => setMonth(monthStart(today))}>
                Today
              </Button>
              <button
                type="button"
                className="grid h-9 w-9 place-items-center rounded-full hover:bg-pavement"
                aria-label="Next month"
                onClick={() => setMonth(addMonths(month, 1))}
              >
                <ChevronRight className="h-5 w-5" aria-hidden="true" />
              </button>
            </span>
          }
        >
          {!entries && !error && <Loading />}
          <div className="grid grid-cols-7 gap-1 text-center text-xs font-bold text-ink-faint" aria-hidden="true">
            {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((d) => (
              <span key={d}>{d}</span>
            ))}
          </div>
          <div className="mt-1 grid grid-cols-7 gap-1" role="grid" aria-label="Month">
            {days.map((d) => {
              const list = on(d)
              const inMonth = d.slice(0, 7) === month.slice(0, 7)
              return (
                <button
                  key={d}
                  type="button"
                  onClick={() => setSelected(d)}
                  aria-pressed={selected === d}
                  aria-label={`${formatDateLong(d)}: ${list.length} item${list.length === 1 ? '' : 's'}`}
                  className={cn(
                    'flex min-h-[4.5rem] flex-col items-stretch gap-0.5 rounded-lg p-1 text-left ring-1 transition-colors',
                    selected === d ? 'ring-2 ring-navy-900' : 'ring-line hover:ring-navy-600/40',
                    !inMonth && 'opacity-45',
                    d === today && 'bg-sky-50',
                  )}
                >
                  <span className="text-xs font-extrabold">{Number(d.slice(8))}</span>
                  {list.slice(0, 3).map((e) => (
                    <span
                      key={e.id}
                      className={cn(
                        'truncate rounded px-1 text-[0.65rem] leading-4 font-bold',
                        e.kind !== 'booking'
                          ? 'bg-sunset-300 text-navy-950'
                          : e.active
                            ? 'bg-navy-900 text-white'
                            : 'border border-dashed border-navy-600 text-navy-900',
                      )}
                    >
                      {e.kind === 'booking' ? (e.customerName?.split(' ')[0] ?? e.reference) : (e.label ?? e.kind)}
                    </span>
                  ))}
                  {list.length > 3 && <span className="text-[0.65rem] font-bold text-ink-faint">+{list.length - 3}</span>}
                </button>
              )
            })}
          </div>
          <p className="mt-3 flex flex-wrap gap-4 text-xs text-ink-soft">
            <span className="inline-flex items-center gap-1.5">
              <span className="h-3 w-5 rounded bg-navy-900" /> Confirmed booking
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-3 w-5 rounded border border-dashed border-navy-600" /> Open request
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-3 w-5 rounded bg-sunset-300" /> Blocked time
            </span>
          </p>
        </AdminCard>

        <div className="space-y-6">
          <AdminCard title={formatDateLong(selected)}>
            {dayEntries.length === 0 ? (
              <p className="text-ink-faint">Nothing scheduled — the SUV is free all day.</p>
            ) : (
              <ul className="space-y-3">
                {dayEntries.map((e) => (
                  <li key={e.id} className="rounded-xl bg-pavement p-3 text-sm">
                    <p className="font-extrabold">
                      {t12(e.startsAt)} –{' '}
                      {e.endsAt.slice(0, 10) === e.startsAt.slice(0, 10) ? t12(e.endsAt) : `${formatDateLong(e.endsAt.slice(0, 10))} ${t12(e.endsAt)}`}
                    </p>
                    {e.kind === 'booking' ? (
                      <p>
                        <Link to={`/admin/bookings/${e.bookingId}`} className="font-bold text-navy-900 underline underline-offset-4">
                          {e.reference}
                        </Link>{' '}
                        · {e.customerName} · {e.category ? categoryLabels[e.category] : ''} · {e.status ? statusLabels[e.status] : ''}
                        {!e.active && <span className="block text-ink-soft">Not holding the SUV until confirmed.</span>}
                      </p>
                    ) : (
                      <p className="flex items-center justify-between gap-2">
                        <span>
                          {BLOCK_KINDS.find((k) => k.id === e.kind)?.label ?? e.kind}
                          {e.note ? ` — ${e.note}` : ''}
                        </span>
                        <button
                          type="button"
                          aria-label="Remove this block"
                          className="grid h-8 w-8 place-items-center rounded-full text-danger hover:bg-white"
                          onClick={async () => {
                            try {
                              await api!.deleteBlock(e.id)
                              load()
                            } catch (err) {
                              setError(handleError(err))
                            }
                          }}
                        >
                          <Trash2 className="h-4 w-4" aria-hidden="true" />
                        </button>
                      </p>
                    )}
                    <p className="text-xs text-ink-faint">
                      Blocked {t12(e.blockedFrom)} – {t12(e.blockedUntil)} including buffers
                    </p>
                  </li>
                ))}
              </ul>
            )}
          </AdminCard>
          <BlockForm date={selected} onSaved={load} />
        </div>
      </div>
    </div>
  )
}

function BlockForm({ date, onSaved }: { date: string; onSaved: () => void }) {
  const { api, handleError } = useAuth()
  const [kind, setKind] = useState<(typeof BLOCK_KINDS)[number]['id']>('maintenance')
  const [startsAt, setStartsAt] = useState(`${date}T08:00`)
  const [endsAt, setEndsAt] = useState(`${date}T17:00`)
  const [note, setNote] = useState('')
  const [error, setError] = useState('')
  const [check, setCheck] = useState<ScheduleConflict[] | null>(null)
  const [busy, setBusy] = useState(false)
  useEffect(() => {
    setStartsAt(`${date}T08:00`)
    setEndsAt(`${date}T17:00`)
    setCheck(null)
  }, [date])

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    setBusy(true)
    setError('')
    try {
      await api!.createBlock({ kind, startsAt, endsAt, note: note.trim() || null })
      setNote('')
      onSaved()
    } catch (err) {
      setError(handleError(err))
    } finally {
      setBusy(false)
    }
  }
  return (
    <AdminCard title="Block time">
      <form onSubmit={submit} className="space-y-3">
        <label className="block text-sm">
          <span className="field-label">Reason</span>
          <select className="field-input" value={kind} onChange={(e) => setKind(e.target.value as typeof kind)}>
            {BLOCK_KINDS.map((k) => (
              <option key={k.id} value={k.id}>
                {k.label}
              </option>
            ))}
          </select>
        </label>
        <div className="grid gap-3 sm:grid-cols-2">
          <label className="text-sm">
            <span className="field-label">From</span>
            <input type="datetime-local" required className="field-input" value={startsAt} onChange={(e) => setStartsAt(e.target.value)} />
          </label>
          <label className="text-sm">
            <span className="field-label">Until</span>
            <input type="datetime-local" required className="field-input" value={endsAt} onChange={(e) => setEndsAt(e.target.value)} />
          </label>
        </div>
        <label className="block text-sm">
          <span className="field-label">Note (optional)</span>
          <input className="field-input" value={note} onChange={(e) => setNote(e.target.value)} placeholder="e.g. Tire change" />
        </label>
        {error && <ErrorNote message={error} />}
        {check && (
          <p className={cn('rounded-xl p-3 text-sm', check.length ? 'bg-red-50 text-danger' : 'bg-sky-50 text-navy-900')} role="status">
            {check.length ? `Overlaps: ${check.map((c) => c.reference ?? c.label ?? c.kind).join(', ')}` : 'The SUV is free for this time (including buffers).'}
          </p>
        )}
        <div className="flex flex-wrap gap-2">
          <Button type="submit" size="sm" disabled={busy}>
            Block this time
          </Button>
          <Button
            size="sm"
            variant="outline"
            onClick={async () => {
              try {
                setCheck((await api!.checkSchedule(startsAt, endsAt)).conflicts)
              } catch (err) {
                setError(handleError(err))
              }
            }}
          >
            Check availability
          </Button>
        </div>
      </form>
    </AdminCard>
  )
}
