import { CalendarCheck2, CalendarX2 } from 'lucide-react'
import { useEffect, useState } from 'react'
import { useSiteSettings } from '../../hooks/SiteSettings'
import { apiEnabled, getAvailability, type BusyPeriod } from '../../lib/api'
import { formatTime12 } from '../../lib/booking'

/**
 * When the owner publishes availability, shows when the SUV is already
 * reserved on the chosen day. This is a guide only — the server checks
 * every request and the owner confirms each booking.
 */
export function AvailabilityNotice({ date, time }: { date: string; time: string }) {
  const { showAvailability } = useSiteSettings()
  const [busy, setBusy] = useState<BusyPeriod[] | null>(null)
  useEffect(() => {
    if (!apiEnabled || !showAvailability || !/^\d{4}-\d{2}-\d{2}$/.test(date)) {
      setBusy(null)
      return
    }
    const ctrl = new AbortController()
    getAvailability(date, date, ctrl.signal)
      .then((r) => setBusy(r.published ? r.busy : null))
      .catch(() => setBusy(null))
    return () => ctrl.abort()
  }, [date, showAvailability])
  if (!busy) return null
  const sameDay = (p: BusyPeriod) => ({
    from: p.start.slice(0, 10) < date ? '12:00 AM' : formatTime12(p.start.slice(11)),
    to: p.end.slice(0, 10) > date ? 'end of day' : formatTime12(p.end.slice(11)),
  })
  const clash = time && busy.some((p) => p.start <= `${date}T${time}` && `${date}T${time}` < p.end)
  if (busy.length === 0) {
    return (
      <p className="flex items-start gap-2 rounded-xl bg-sky-50 px-4 py-3 text-sm text-navy-900">
        <CalendarCheck2 className="mt-0.5 h-4 w-4 shrink-0 text-success" aria-hidden="true" />
        No reservations on this day yet. Send your request and we’ll confirm.
      </p>
    )
  }
  return (
    <div className={`rounded-xl px-4 py-3 text-sm ${clash ? 'bg-[#fdecea] text-danger' : 'bg-sky-50 text-navy-900'}`} role={clash ? 'alert' : undefined}>
      <p className="flex items-start gap-2 font-bold">
        <CalendarX2 className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
        {clash ? 'The SUV is already reserved at this time.' : 'The SUV is already reserved for part of this day:'}
      </p>
      <ul className="mt-1 ml-6 list-disc">
        {busy.map((p) => {
          const t = sameDay(p)
          return (
            <li key={p.start}>
              {t.from} – {t.to}
            </li>
          )
        })}
      </ul>
      <p className="mt-1 ml-6 text-ink-soft">Times include travel buffers. Pick another time, or contact us and we’ll try to help.</p>
    </div>
  )
}
