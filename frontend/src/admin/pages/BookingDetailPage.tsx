import { ArrowLeft, CalendarClock, Check, Mail, MessageCircle, Phone, Receipt, X } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { Button, ButtonAnchor } from '../../components/ui/Button'
import { useSiteSettings } from '../../hooks/SiteSettings'
import { interestLabel } from '../../content/interests'
import {
  airportNames,
  bookingTypes,
  formatDateLong,
  formatTime12,
  luggageSummary,
  paceLabels,
  passengerSummary,
  tripTypeLabels,
  type AirportCode,
  type BookingType,
  type TravelPace,
} from '../../lib/booking'
import { telHref } from '../../lib/phone'
import { formatPrice } from '../../lib/tours'
import { whatsappLink } from '../../lib/whatsapp'
import { BOOKING_STATUSES, categoryLabels, statusLabels, type BookingDetail, type BookingStatus, type Quote } from '../adminApi'
import { useAuth } from '../auth'
import { AdminCard, ErrorNote, Loading, StatusBadge, fmtDateTime } from '../ui'

const fmtLocal = (local: string) => `${formatDateLong(local.slice(0, 10))}, ${formatTime12(local.slice(11, 16))}`
const dollarsToCents = (v: string) => (v.trim() === '' ? null : Math.round(Number(v) * 100))

export default function BookingDetailPage() {
  const { id } = useParams()
  const { api, handleError } = useAuth()
  const { destinations, experiences } = useSiteSettings()
  const [detail, setDetail] = useState<BookingDetail | null>(null)
  const [error, setError] = useState('')
  const [status, setStatus] = useState<BookingStatus>('new')
  const [note, setNote] = useState('')
  const [reason, setReason] = useState('')
  const [notify, setNotify] = useState(true)
  const [adminNotes, setAdminNotes] = useState('')
  const [saving, setSaving] = useState(false)
  const [saved, setSaved] = useState('')

  const load = (r: BookingDetail) => {
    setDetail(r)
    setStatus(r.booking.status)
    setAdminNotes(r.booking.adminNotes ?? '')
  }

  useEffect(() => {
    if (!api || !id) return
    api
      .booking(Number(id))
      .then(load)
      .catch((e) => setError(handleError(e)))
  }, [api, id, handleError])

  if (error && !detail) return <ErrorNote message={error} />
  if (!detail) return <Loading />
  const { booking, history, itinerary } = detail

  const save = async (override?: BookingStatus) => {
    if (!api) return
    const next = override ?? status
    setSaving(true)
    setError('')
    setSaved('')
    try {
      const r = await api.updateBooking(booking.id, {
        ...(next !== booking.status ? { status: next } : {}),
        adminNotes: adminNotes.trim() || null,
        ...(note.trim() ? { note: note.trim() } : {}),
        ...(reason.trim() ? { reason: reason.trim() } : {}),
        notifyCustomer: notify && Boolean(booking.customerEmail),
      })
      load(r)
      setNote('')
      setReason('')
      setSaved(
        next === 'confirmed' && booking.status !== 'confirmed'
          ? `Confirmed — the SUV is now reserved.${r.emailed ? ' The customer was emailed.' : ''}`
          : `Changes saved.${r.emailed ? ' The customer was emailed.' : ''}`,
      )
    } catch (e) {
      setError(handleError(e))
      setStatus(booking.status)
    } finally {
      setSaving(false)
    }
  }

  const name = (slug: string) => destinations.find((d) => d.slug === slug)?.name ?? slug
  const experience = experiences.find((e) => e.slug === booking.experienceSlug)
  const rows: [string, string][] = [
    ['Type', `${bookingTypes[booking.bookingType as BookingType]?.label ?? booking.bookingType} · ${categoryLabels[booking.category]}`],
    ...(experience ? [['Experience', experience.name] as [string, string]] : []),
    ...(booking.durationType ? [['Duration', booking.durationType === 'half_day' ? 'Half day' : 'Full day'] as [string, string]] : []),
    ...(booking.tripDays > 1
      ? [['Days', `${booking.tripDays}${booking.endDate ? ` (until ${formatDateLong(booking.endDate)})` : ''}`] as [string, string]]
      : []),
    ...(booking.airportCode
      ? [
          [
            'Airport',
            `${airportNames[booking.airportCode as AirportCode] ?? booking.airportCode}${booking.airportDirection ? ` — ${booking.airportDirection === 'pickup' ? 'pickup' : 'drop-off'}` : ''}`,
          ] as [string, string],
        ]
      : []),
    ...(booking.tripType === 'round_trip' ? [['Trip', tripTypeLabels.round_trip] as [string, string]] : []),
    ['Pickup', booking.pickupAddress],
    ['Destination', booking.dropoffAddress],
    ...(booking.additionalStops.length ? [['Extra stops', booking.additionalStops.join('\n')] as [string, string]] : []),
    ...(booking.destinations.length ? [['Destinations', booking.destinations.map(name).join(', ')] as [string, string]] : []),
    ['Start', `${formatDateLong(booking.pickupDate)}, ${formatTime12(booking.pickupTime)} ET`],
    ...(booking.tripType === 'round_trip' && booking.returnDate
      ? [['Return', `${formatDateLong(booking.returnDate)}, ${formatTime12(booking.returnTime ?? '')} ET`] as [string, string]]
      : []),
    ...(booking.flightNumber ? [['Flight', booking.flightNumber] as [string, string]] : []),
    ...(booking.sightseeingAfterPickup ? [['Sightseeing', 'Requested after pickup'] as [string, string]] : []),
    ...(booking.routeDistanceMiles !== null
      ? [
          ['Route', `${booking.routeDistanceMiles} mi${booking.routeDurationMinutes ? `, ~${booking.routeDurationMinutes} min` : ''} (Google Maps)`] as [
            string,
            string,
          ],
        ]
      : []),
    ...(booking.fareEstimateCents !== null ? [['Estimate shown', formatPrice(booking.fareEstimateCents)] as [string, string]] : []),
    ['Passengers', passengerSummary(booking)],
    ['Luggage', luggageSummary(booking.luggage)],
    ...(booking.interests.length ? [['Interests', booking.interests.map(interestLabel).join(', ')] as [string, string]] : []),
    ...(booking.travelPace ? [['Pace', paceLabels[booking.travelPace as TravelPace] ?? booking.travelPace] as [string, string]] : []),
    ...(booking.budget ? [['Budget', booking.budget] as [string, string]] : []),
    ...(booking.accommodation ? [['Accommodation', booking.accommodation] as [string, string]] : []),
  ]
  const phoneDigits = booking.customerPhone.replace(/\D/g, '')
  const open = booking.status === 'new' || booking.status === 'pending'

  return (
    <div className="space-y-6">
      <Link to="/admin/bookings" className="inline-flex items-center gap-2 text-sm font-bold text-navy-900 hover:underline">
        <ArrowLeft className="h-4 w-4" aria-hidden="true" /> All bookings
      </Link>
      <div className="flex flex-wrap items-center gap-3">
        <h1 className="text-3xl">{booking.reference}</h1>
        <StatusBadge status={booking.status} />
        <span className="text-sm text-ink-faint">Received {fmtDateTime(booking.createdAt)}</span>
      </div>
      {booking.statusReason && <p className="text-sm text-ink-soft">Reason: {booking.statusReason}</p>}

      {open && (
        <div className="flex flex-wrap items-center gap-3 rounded-2xl bg-sky-50 p-4 ring-1 ring-sky-200">
          <p className="mr-auto text-sm text-navy-900">
            <strong>New request.</strong> Accepting reserves the SUV for the times below — the server refuses if they overlap another confirmed booking or
            block.
          </p>
          <Button size="sm" onClick={() => save('confirmed')} disabled={saving} icon={<Check className="h-4 w-4" aria-hidden="true" />}>
            Accept & confirm
          </Button>
          <Button size="sm" variant="outline" onClick={() => save('declined')} disabled={saving} icon={<X className="h-4 w-4" aria-hidden="true" />}>
            Decline
          </Button>
        </div>
      )}
      {error && <ErrorNote message={error} />}
      {saved && (
        <p role="status" className="text-sm font-bold text-success">
          {saved}
        </p>
      )}

      <div className="grid gap-6 xl:grid-cols-[1.3fr_1fr]">
        <div className="space-y-6">
          <AdminCard title="Request">
            <dl className="grid gap-x-6 gap-y-2 sm:grid-cols-[9rem_1fr]">
              {rows.map(([k, v]) => (
                <div key={k} className="contents">
                  <dt className="text-sm text-ink-faint">{k}</dt>
                  <dd className="font-semibold break-words whitespace-pre-line text-navy-900">{v}</dd>
                </div>
              ))}
            </dl>
            {booking.notes && (
              <div className="mt-5 rounded-xl bg-pavement p-4">
                <p className="text-sm font-bold text-ink-soft">Customer instructions</p>
                <p className="mt-1 whitespace-pre-line">{booking.notes}</p>
              </div>
            )}
          </AdminCard>

          {itinerary && (
            <AdminCard title="Customer itinerary">
              <ol className="space-y-4">
                {itinerary.days.map((d) => (
                  <li key={d.dayNumber}>
                    <p className="font-extrabold">
                      Day {d.dayNumber}
                      {d.date ? ` · ${formatDateLong(d.date)}` : ''}
                      {d.title ? ` — ${d.title}` : ''}
                    </p>
                    <ul className="mt-1 space-y-0.5 text-sm">
                      {d.stops.map((s, i) => (
                        <li key={i} className="flex gap-3">
                          <span className="w-16 shrink-0 text-ink-faint tabular-nums">{s.plannedTime ? formatTime12(s.plannedTime) : ''}</span>
                          <span>
                            {s.name}
                            {s.durationMinutes ? <span className="text-ink-faint"> · {s.durationMinutes} min</span> : null}
                          </span>
                        </li>
                      ))}
                    </ul>
                  </li>
                ))}
              </ol>
            </AdminCard>
          )}

          <Reservations detail={detail} onChange={load} />
          <Quotes detail={detail} onChange={load} />

          <AdminCard title="Customer">
            <p className="text-lg font-extrabold text-navy-900">{booking.customerName}</p>
            {booking.customerEmail && <p className="text-ink-soft">{booking.customerEmail}</p>}
            <p className="text-ink-soft">{booking.customerPhone}</p>
            <div className="mt-4 flex flex-wrap gap-2">
              <ButtonAnchor size="sm" variant="secondary" href={telHref(booking.customerPhone)} icon={<Phone className="h-4 w-4" aria-hidden="true" />}>
                Call
              </ButtonAnchor>
              {phoneDigits.length >= 10 && (
                <ButtonAnchor
                  size="sm"
                  variant="whatsapp"
                  href={whatsappLink(
                    phoneDigits.length === 10 ? `1${phoneDigits}` : phoneDigits,
                    `Hi ${booking.customerName.split(' ')[0]}, this is gojerzy about your request ${booking.reference}.`,
                  )}
                  target="_blank"
                  rel="noopener noreferrer"
                  icon={<MessageCircle className="h-4 w-4" aria-hidden="true" />}
                >
                  WhatsApp
                </ButtonAnchor>
              )}
              {booking.customerEmail && (
                <ButtonAnchor
                  size="sm"
                  variant="outline"
                  href={`mailto:${booking.customerEmail}?subject=${encodeURIComponent(`Your gojerzy request ${booking.reference}`)}`}
                  icon={<Mail className="h-4 w-4" aria-hidden="true" />}
                >
                  Email
                </ButtonAnchor>
              )}
            </div>
          </AdminCard>
        </div>

        <div className="space-y-6">
          <AdminCard title="Update booking">
            <div className="space-y-4">
              <div>
                <label htmlFor="bd-status" className="field-label">
                  Status
                </label>
                <select id="bd-status" value={status} onChange={(e) => setStatus(e.target.value as BookingStatus)} className="field-input">
                  {BOOKING_STATUSES.map((s) => (
                    <option key={s} value={s}>
                      {statusLabels[s]}
                    </option>
                  ))}
                </select>
                <p className="field-hint">Confirmed and completed bookings hold the SUV. Declining or cancelling frees the time.</p>
              </div>
              {(status === 'declined' || status === 'cancelled') && status !== booking.status && (
                <div>
                  <label htmlFor="bd-reason" className="field-label">
                    Reason <span className="font-normal text-ink-faint">(shared with the customer if emailed)</span>
                  </label>
                  <input
                    id="bd-reason"
                    value={reason}
                    onChange={(e) => setReason(e.target.value)}
                    className="field-input"
                    placeholder="e.g. The SUV is already booked that day"
                  />
                </div>
              )}
              <div>
                <label htmlFor="bd-note" className="field-label">
                  Note for the history log <span className="font-normal text-ink-faint">(optional)</span>
                </label>
                <input id="bd-note" value={note} onChange={(e) => setNote(e.target.value)} placeholder="e.g. Fare agreed by phone" className="field-input" />
              </div>
              <div>
                <label htmlFor="bd-admin-notes" className="field-label">
                  Internal notes
                </label>
                <textarea
                  id="bd-admin-notes"
                  rows={4}
                  value={adminNotes}
                  onChange={(e) => setAdminNotes(e.target.value)}
                  className="field-input"
                  placeholder="Fare, pickup point, anything to remember"
                />
              </div>
              <label className={`flex items-start gap-2 text-sm ${booking.customerEmail ? '' : 'opacity-60'}`}>
                <input
                  type="checkbox"
                  className="mt-0.5 h-4 w-4 accent-navy-900"
                  checked={notify && Boolean(booking.customerEmail)}
                  disabled={!booking.customerEmail}
                  onChange={(e) => setNotify(e.target.checked)}
                />
                <span>
                  {booking.customerEmail
                    ? 'Email the customer when confirming, declining or cancelling'
                    : 'No email address — contact the customer by phone or WhatsApp'}
                </span>
              </label>
              <Button onClick={() => save()} disabled={saving} aria-busy={saving}>
                {saving ? 'Saving…' : 'Save changes'}
              </Button>
            </div>
          </AdminCard>
          <AdminCard title="History">
            {history.length === 0 ? (
              <p className="text-ink-faint">No changes yet.</p>
            ) : (
              <ol className="space-y-4">
                {history.map((h) => (
                  <li key={h.id} className="border-l-2 border-line pl-4">
                    <p className="font-bold text-navy-900">
                      {!h.fromStatus
                        ? `Received as ${statusLabels[h.toStatus]}`
                        : h.eventType === 'quote'
                          ? 'Quote'
                          : h.eventType === 'reservation'
                            ? 'Reservation times'
                            : h.eventType === 'message'
                              ? 'Customer notified'
                              : h.fromStatus === h.toStatus
                                ? 'Note added'
                                : `${statusLabels[h.fromStatus]} → ${statusLabels[h.toStatus]}`}
                    </p>
                    {h.note && <p className="text-ink-soft">{h.note}</p>}
                    <p className="text-xs text-ink-faint">
                      {fmtDateTime(h.createdAt)}
                      {h.changedBy ? ` by ${h.changedBy}` : ''}
                    </p>
                  </li>
                ))}
              </ol>
            )}
          </AdminCard>
        </div>
      </div>
    </div>
  )
}

function Reservations({ detail, onChange }: { detail: BookingDetail; onChange: (d: BookingDetail) => void }) {
  const { api, handleError } = useAuth()
  const [editing, setEditing] = useState(false)
  const [windows, setWindows] = useState(detail.reservations.map((r) => ({ label: r.label ?? '', startsAt: r.startsAt, endsAt: r.endsAt })))
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  useEffect(() => setWindows(detail.reservations.map((r) => ({ label: r.label ?? '', startsAt: r.startsAt, endsAt: r.endsAt }))), [detail.reservations])
  const holds = detail.reservations.some((r) => r.active)
  const save = async () => {
    if (!api) return
    setBusy(true)
    setError('')
    try {
      onChange(
        await api.setReservations(
          detail.booking.id,
          windows.map((w) => ({ label: w.label || null, startsAt: w.startsAt, endsAt: w.endsAt })),
        ),
      )
      setEditing(false)
    } catch (e) {
      setError(handleError(e))
    } finally {
      setBusy(false)
    }
  }
  return (
    <AdminCard
      title={
        <span className="flex items-center gap-2">
          <CalendarClock className="h-5 w-5 text-sky-700" aria-hidden="true" /> SUV reservation
        </span>
      }
      action={
        !editing && (
          <Button size="sm" variant="outline" onClick={() => setEditing(true)}>
            Adjust times
          </Button>
        )
      }
    >
      <p className="mb-3 text-sm text-ink-soft">
        {holds ? 'This booking holds the SUV for these times (plus buffers).' : 'Estimated from the request. The SUV is held only once you confirm.'}
      </p>
      {!editing ? (
        <ul className="space-y-2">
          {detail.reservations.map((r) => (
            <li key={r.id} className="rounded-xl bg-pavement px-4 py-3 text-sm">
              <span className="font-extrabold">{r.label}</span> · {fmtLocal(r.startsAt)} → {fmtLocal(r.endsAt)}
              <span className="block text-xs text-ink-faint">
                Blocked with buffers: {fmtLocal(r.blockedFrom)} → {fmtLocal(r.blockedUntil)} · {r.active ? 'holding the SUV' : 'not holding the SUV'}
              </span>
            </li>
          ))}
        </ul>
      ) : (
        <div className="space-y-3">
          {windows.map((w, i) => (
            <div key={i} className="grid gap-2 rounded-xl bg-pavement p-3 sm:grid-cols-[7rem_1fr_1fr_auto] sm:items-end">
              <label className="text-sm">
                <span className="field-label">Label</span>
                <input
                  className="field-input h-10"
                  value={w.label}
                  onChange={(e) => setWindows((ws) => ws.map((x, j) => (j === i ? { ...x, label: e.target.value } : x)))}
                />
              </label>
              <label className="text-sm">
                <span className="field-label">Starts</span>
                <input
                  type="datetime-local"
                  className="field-input h-10"
                  value={w.startsAt}
                  onChange={(e) => setWindows((ws) => ws.map((x, j) => (j === i ? { ...x, startsAt: e.target.value } : x)))}
                />
              </label>
              <label className="text-sm">
                <span className="field-label">Ends</span>
                <input
                  type="datetime-local"
                  className="field-input h-10"
                  value={w.endsAt}
                  onChange={(e) => setWindows((ws) => ws.map((x, j) => (j === i ? { ...x, endsAt: e.target.value } : x)))}
                />
              </label>
              <Button size="sm" variant="ghost" disabled={windows.length < 2} onClick={() => setWindows((ws) => ws.filter((_, j) => j !== i))}>
                Remove
              </Button>
            </div>
          ))}
          <div className="flex flex-wrap gap-2">
            <Button
              size="sm"
              variant="outline"
              onClick={() => setWindows((ws) => [...ws, { label: 'Extra', startsAt: ws.at(-1)?.endsAt ?? '', endsAt: ws.at(-1)?.endsAt ?? '' }])}
            >
              Add window
            </Button>
            <Button size="sm" onClick={save} disabled={busy}>
              {busy ? 'Saving…' : 'Save times'}
            </Button>
            <Button size="sm" variant="ghost" onClick={() => setEditing(false)}>
              Cancel
            </Button>
          </div>
          <p className="text-xs text-ink-faint">Times are New York time. The configured buffer is added before and after each window.</p>
        </div>
      )}
      {error && (
        <div className="mt-3">
          <ErrorNote message={error} />
        </div>
      )}
    </AdminCard>
  )
}

function Quotes({ detail, onChange }: { detail: BookingDetail; onChange: (d: BookingDetail) => void }) {
  const { api, handleError } = useAuth()
  const { pricing } = useSiteSettings()
  const [form, setForm] = useState({
    amount: '',
    deposit: '',
    inclusions: pricing.inclusions.join('\n'),
    exclusions: pricing.exclusions.join('\n'),
    notes: '',
    validUntil: '',
  })
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const create = async () => {
    if (!api) return
    const amountCents = dollarsToCents(form.amount)
    if (amountCents === null || Number.isNaN(amountCents) || amountCents < 0) {
      setError('Enter the quoted amount in dollars.')
      return
    }
    setBusy(true)
    setError('')
    try {
      onChange(
        await api.createQuote(detail.booking.id, {
          amountCents,
          depositCents: dollarsToCents(form.deposit),
          inclusions: form.inclusions.trim() || null,
          exclusions: form.exclusions.trim() || null,
          notes: form.notes.trim() || null,
          validUntil: form.validUntil || null,
        }),
      )
      setForm((f) => ({ ...f, amount: '', deposit: '', notes: '', validUntil: '' }))
    } catch (e) {
      setError(handleError(e))
    } finally {
      setBusy(false)
    }
  }
  const setQuoteStatus = async (q: Quote, status: Quote['status'], sendEmail = false) => {
    if (!api) return
    setBusy(true)
    setError('')
    try {
      onChange(await api.updateQuote(q.id, status, sendEmail))
    } catch (e) {
      setError(handleError(e))
    } finally {
      setBusy(false)
    }
  }
  return (
    <AdminCard
      title={
        <span className="flex items-center gap-2">
          <Receipt className="h-5 w-5 text-sky-700" aria-hidden="true" /> Quotes
        </span>
      }
    >
      {detail.quotes.length > 0 && (
        <ul className="mb-5 space-y-3">
          {detail.quotes.map((q) => (
            <li key={q.id} className="rounded-xl bg-pavement p-4 text-sm">
              <p className="flex flex-wrap items-baseline gap-x-3">
                <span className="text-lg font-black">{formatPrice(q.amountCents)}</span>
                {q.depositCents !== null && <span>deposit {formatPrice(q.depositCents)}</span>}
                <span className="rounded-full bg-white px-2 py-0.5 text-xs font-extrabold uppercase">{q.status}</span>
                {q.validUntil && <span className="text-ink-faint">valid until {formatDateLong(q.validUntil)}</span>}
              </p>
              {q.inclusions && <p className="mt-1 whitespace-pre-line">Included: {q.inclusions}</p>}
              {q.exclusions && <p className="mt-1 whitespace-pre-line text-ink-soft">Not included: {q.exclusions}</p>}
              {q.notes && <p className="mt-1 text-ink-soft">{q.notes}</p>}
              <div className="mt-3 flex flex-wrap gap-2">
                {q.status === 'draft' && (
                  <>
                    {detail.booking.customerEmail && (
                      <Button size="sm" disabled={busy} onClick={() => setQuoteStatus(q, 'sent', true)}>
                        Email to customer
                      </Button>
                    )}
                    <Button size="sm" variant="outline" disabled={busy} onClick={() => setQuoteStatus(q, 'sent')}>
                      Mark as sent
                    </Button>
                  </>
                )}
                {q.status === 'sent' && (
                  <>
                    <Button size="sm" variant="secondary" disabled={busy} onClick={() => setQuoteStatus(q, 'accepted')}>
                      Customer accepted
                    </Button>
                    <Button size="sm" variant="outline" disabled={busy} onClick={() => setQuoteStatus(q, 'declined')}>
                      Customer declined
                    </Button>
                  </>
                )}
                {(q.status === 'draft' || q.status === 'sent') && (
                  <Button size="sm" variant="ghost" disabled={busy} onClick={() => setQuoteStatus(q, 'withdrawn')}>
                    Withdraw
                  </Button>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}
      <div className="grid gap-3 sm:grid-cols-3">
        <label className="text-sm">
          <span className="field-label">Amount ($)</span>
          <input inputMode="decimal" className="field-input" value={form.amount} onChange={(e) => setForm({ ...form, amount: e.target.value })} />
        </label>
        <label className="text-sm">
          <span className="field-label">Deposit ($, optional)</span>
          <input inputMode="decimal" className="field-input" value={form.deposit} onChange={(e) => setForm({ ...form, deposit: e.target.value })} />
        </label>
        <label className="text-sm">
          <span className="field-label">Valid until</span>
          <input type="date" className="field-input" value={form.validUntil} onChange={(e) => setForm({ ...form, validUntil: e.target.value })} />
        </label>
        <label className="text-sm sm:col-span-3">
          <span className="field-label">Included</span>
          <textarea rows={2} className="field-input" value={form.inclusions} onChange={(e) => setForm({ ...form, inclusions: e.target.value })} />
        </label>
        <label className="text-sm sm:col-span-3">
          <span className="field-label">Not included</span>
          <textarea rows={2} className="field-input" value={form.exclusions} onChange={(e) => setForm({ ...form, exclusions: e.target.value })} />
        </label>
        <label className="text-sm sm:col-span-3">
          <span className="field-label">Notes for the customer</span>
          <input className="field-input" value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} />
        </label>
      </div>
      {error && (
        <div className="mt-3">
          <ErrorNote message={error} />
        </div>
      )}
      <Button className="mt-4" size="sm" onClick={create} disabled={busy}>
        Save quote as draft
      </Button>
    </AdminCard>
  )
}
