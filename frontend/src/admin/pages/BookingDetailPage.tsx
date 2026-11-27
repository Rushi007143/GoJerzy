import { ArrowLeft, Mail, MessageCircle, Phone } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { Button, ButtonAnchor } from '../../components/ui/Button'
import { getDestination } from '../../content/destinations'
import { serviceTypes } from '../../content/services'
import { formatDateLong, formatTime12, luggageSummary, passengerSummary, tripTypeLabels, vehicleLabels, type VehiclePreference } from '../../lib/booking'
import { telHref } from '../../lib/phone'
import { whatsappLink } from '../../lib/whatsapp'
import { BOOKING_STATUSES, statusLabels, type AdminBooking, type BookingStatus, type StatusChange } from '../adminApi'
import { useAuth } from '../auth'
import { AdminCard, ErrorNote, Loading, StatusBadge, fmtDateTime } from '../ui'

export default function BookingDetailPage() {
  const { id } = useParams()
  const { api, handleError } = useAuth()
  const [booking, setBooking] = useState<AdminBooking | null>(null)
  const [history, setHistory] = useState<StatusChange[]>([])
  const [error, setError] = useState('')
  const [status, setStatus] = useState<BookingStatus>('new')
  const [note, setNote] = useState('')
  const [adminNotes, setAdminNotes] = useState('')
  const [saving, setSaving] = useState(false)
  const [saved, setSaved] = useState('')

  useEffect(() => {
    if (!api || !id) return
    api
      .booking(Number(id))
      .then((r) => {
        setBooking(r.booking)
        setHistory(r.history)
        setStatus(r.booking.status)
        setAdminNotes(r.booking.adminNotes ?? '')
      })
      .catch((e) => setError(handleError(e)))
  }, [api, id, handleError])

  if (error && !booking) return <ErrorNote message={error} />
  if (!booking) return <Loading />

  const save = async () => {
    if (!api) return
    setSaving(true)
    setError('')
    setSaved('')
    try {
      const r = await api.updateBooking(booking.id, {
        ...(status !== booking.status ? { status } : {}),
        adminNotes: adminNotes.trim() || null,
        ...(note.trim() ? { note: note.trim() } : {}),
      })
      setBooking(r.booking)
      setHistory(r.history)
      setNote('')
      setSaved('Changes saved.')
    } catch (e) {
      setError(handleError(e))
    } finally {
      setSaving(false)
    }
  }

  const tour = booking.tourSlug ? getDestination(booking.tourSlug) : undefined
  const rows: [string, string][] = [
    [
      'Service',
      (serviceTypes[booking.serviceType as keyof typeof serviceTypes] ?? booking.serviceType) +
        (tour ? ` — ${tour.name}` : booking.tourSlug ? ` — ${booking.tourSlug}` : ''),
    ],
    ['Trip', tripTypeLabels[booking.tripType]],
    ['Pickup', booking.pickupAddress],
    ['Destination', booking.dropoffAddress],
    ['Pickup time', `${formatDateLong(booking.pickupDate)}, ${formatTime12(booking.pickupTime)} ET`],
    ...(booking.tripType === 'round_trip' && booking.returnDate
      ? [['Return', `${formatDateLong(booking.returnDate)}, ${formatTime12(booking.returnTime ?? '')} ET`] as [string, string]]
      : []),
    ...(booking.flightNumber ? [['Flight', booking.flightNumber] as [string, string]] : []),
    ['Passengers', passengerSummary(booking)],
    ['Luggage', luggageSummary(booking.luggage)],
    ['Vehicle', vehicleLabels[booking.vehiclePreference as VehiclePreference] ?? booking.vehiclePreference],
  ]
  const phoneDigits = booking.customerPhone.replace(/\D/g, '')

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
      <div className="grid gap-6 xl:grid-cols-[1.3fr_1fr]">
        <div className="space-y-6">
          <AdminCard title="Trip">
            <dl className="grid gap-x-6 gap-y-2 sm:grid-cols-[9rem_1fr]">
              {rows.map(([k, v]) => (
                <div key={k} className="contents">
                  <dt className="text-sm text-ink-faint">{k}</dt>
                  <dd className="font-semibold break-words text-navy-900">{v}</dd>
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
          <AdminCard title="Customer">
            <p className="text-lg font-extrabold text-navy-900">{booking.customerName}</p>
            <p className="text-ink-soft">{booking.customerEmail}</p>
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
                    `Hi ${booking.customerName.split(' ')[0]}, this is gojerzy about your booking request ${booking.reference}.`,
                  )}
                  target="_blank"
                  rel="noopener noreferrer"
                  icon={<MessageCircle className="h-4 w-4" aria-hidden="true" />}
                >
                  WhatsApp
                </ButtonAnchor>
              )}
              <ButtonAnchor
                size="sm"
                variant="outline"
                href={`mailto:${booking.customerEmail}?subject=${encodeURIComponent(`Your gojerzy booking ${booking.reference}`)}`}
                icon={<Mail className="h-4 w-4" aria-hidden="true" />}
              >
                Email
              </ButtonAnchor>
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
              </div>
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
                  placeholder="Fare, driver, vehicle, anything the team should know"
                />
              </div>
              {error && <ErrorNote message={error} />}
              {saved && (
                <p role="status" className="text-sm font-bold text-success">
                  {saved}
                </p>
              )}
              <Button onClick={save} disabled={saving} aria-busy={saving}>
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
