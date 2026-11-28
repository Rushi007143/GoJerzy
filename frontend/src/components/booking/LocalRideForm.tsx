import { Car, MessageCircle, Phone, Plus, Ruler, Send, X } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { useSiteSettings } from '../../hooks/SiteSettings'
import { useSessionState } from '../../hooks/useSessionState'
import { ApiError, apiEnabled, createBooking, getFareEstimate, type BookingCreated, type FareEstimate } from '../../lib/api'
import { emptyBooking, LIMITS, nowInNewYork, validateAll, type BookingDraft, type BookingErrors } from '../../lib/booking'
import { formatMiles, formatMinutes } from '../../lib/geo'
import { computeDrivingRoute, routesEnabled } from '../../lib/googleRoutes'
import { telHref } from '../../lib/phone'
import { formatPrice } from '../../lib/tours'
import { buildWhatsAppBookingMessage, whatsappLink } from '../../lib/whatsapp'
import { EndPin, RouteConnector, StartDot } from '../brand/RouteLine'
import { Button, ButtonAnchor } from '../ui/Button'
import { AddressInput } from './AddressInput'
import { AvailabilityNotice } from './AvailabilityNotice'
import { Counter } from './Counter'
import { DateTimeField, Honeypot, TextArea, TextField } from './Fields'
import { RequestConfirmation } from './RequestConfirmation'

const STORAGE_KEY = 'gj-local-ride'
const initial = (): BookingDraft => ({ ...emptyBooking, bookingType: 'local_ride' })

/**
 * Local ride request: pickup, drop-off, optional stops, date and time,
 * travelers and contact. Google Maps (when configured) adds autocomplete and
 * a route estimate; an owner-configured fare estimate appears only when the
 * owner has switched it on. Otherwise the customer requests a fare.
 */
export function LocalRideForm({ onDone }: { onDone?: (done: boolean) => void }) {
  const [params, setParams] = useSearchParams()
  const { contact, pricing } = useSiteSettings()
  const [draft, setDraft] = useSessionState<BookingDraft>(STORAGE_KEY, initial)
  const [errors, setErrors] = useState<BookingErrors>({})
  const [honeypot, setHoneypot] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [formError, setFormError] = useState('')
  const [done, setDone] = useState<{ booking: BookingDraft; result: BookingCreated } | null>(null)
  const [fare, setFare] = useState<FareEstimate | null>(null)
  const [routeState, setRouteState] = useState<'idle' | 'loading' | 'ready' | 'unavailable'>('idle')
  const doneHeading = useRef<HTMLHeadingElement>(null)
  const errorRef = useRef<HTMLDivElement>(null)
  const today = nowInNewYork().date

  // Prefill from the homepage quick-ride card.
  useEffect(() => {
    if (![...params.keys()].length) return
    setDraft((d) => ({
      ...d,
      bookingType: 'local_ride',
      pickupAddress: params.get('pickup') ?? d.pickupAddress,
      pickupPlaceId: params.get('pickupPlace') ?? (params.get('pickup') ? '' : d.pickupPlaceId),
      dropoffAddress: params.get('dropoff') ?? d.dropoffAddress,
      dropoffPlaceId: params.get('dropoffPlace') ?? (params.get('dropoff') ? '' : d.dropoffPlaceId),
      pickupDate: params.get('date') ?? d.pickupDate,
      pickupTime: params.get('time') ?? d.pickupTime,
    }))
    setParams({}, { replace: true })
  }, [params, setParams, setDraft])

  const update = <K extends keyof BookingDraft>(key: K, value: BookingDraft[K]) => {
    setDraft((d) => ({ ...d, [key]: value }))
    if (errors[key]) setErrors((e) => ({ ...e, [key]: undefined }))
  }

  // Route distance and time from Google Maps, when configured.
  const stopsKey = draft.additionalStops.join('|')
  useEffect(() => {
    if (!routesEnabled || draft.pickupAddress.trim().length < 3 || draft.dropoffAddress.trim().length < 3) {
      setRouteState('idle')
      setDraft((d) => (d.routeDistanceMiles === null ? d : { ...d, routeDistanceMiles: null, routeDurationMinutes: null }))
      return
    }
    let live = true
    setRouteState('loading')
    const timer = setTimeout(() => {
      const points = [draft.pickupAddress, ...draft.additionalStops.filter((s) => s.trim().length > 2), draft.dropoffAddress]
      computeDrivingRoute(points).then((r) => {
        if (!live) return
        setRouteState(r ? 'ready' : 'unavailable')
        setDraft((d) => ({ ...d, routeDistanceMiles: r?.distanceMiles ?? null, routeDurationMinutes: r?.durationMinutes ?? null }))
      })
    }, 600)
    return () => {
      live = false
      clearTimeout(timer)
    }
  }, [draft.pickupAddress, draft.dropoffAddress, stopsKey])

  // Fare estimate from the owner's configured rates (only when switched on).
  useEffect(() => {
    if (!apiEnabled || !pricing.localEstimates || draft.routeDistanceMiles === null) {
      setFare(null)
      return
    }
    const ctrl = new AbortController()
    getFareEstimate(
      {
        distanceMiles: draft.routeDistanceMiles,
        durationMinutes: draft.routeDurationMinutes ?? 0,
        stops: draft.additionalStops.filter(Boolean).length,
        pickupTime: draft.pickupTime || null,
      },
      ctrl.signal,
    )
      .then((r) => setFare(r.available && r.estimate ? r.estimate : null))
      .catch(() => setFare(null))
    return () => ctrl.abort()
  }, [pricing.localEstimates, draft.routeDistanceMiles, draft.routeDurationMinutes, draft.additionalStops, draft.pickupTime])

  const setStop = (i: number, value: string) =>
    update(
      'additionalStops',
      draft.additionalStops.map((s, j) => (j === i ? value : s)),
    )
  const removeStop = (i: number) =>
    update(
      'additionalStops',
      draft.additionalStops.filter((_, j) => j !== i),
    )

  const whatsappMessage = buildWhatsAppBookingMessage(draft)

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    setFormError('')
    const found = validateAll(draft)
    setErrors(found)
    if (Object.keys(found).length) {
      setFormError('Please check the highlighted fields.')
      requestAnimationFrame(() => {
        const first = Object.keys(found)[0]
        document.getElementById(`lr-${first}`)?.focus()
      })
      return
    }
    if (!apiEnabled) {
      if (contact.whatsapp) window.open(whatsappLink(contact.whatsapp, whatsappMessage), '_blank', 'noopener')
      return
    }
    setSubmitting(true)
    try {
      const result = await createBooking(draft, honeypot)
      setDone({ booking: draft, result })
      onDone?.(true)
      setDraft(initial())
      window.scrollTo({ top: 0 })
      requestAnimationFrame(() => doneHeading.current?.focus())
    } catch (err) {
      if (err instanceof ApiError) {
        if (Object.keys(err.fieldErrors).length) setErrors(err.fieldErrors as BookingErrors)
        setFormError(err.message)
      } else setFormError('Something went wrong. Please try again, or message us on WhatsApp.')
      requestAnimationFrame(() => errorRef.current?.focus())
    } finally {
      setSubmitting(false)
    }
  }

  if (done) {
    return (
      <RequestConfirmation
        booking={done.booking}
        result={done.result}
        headingRef={doneHeading}
        resetLabel="Request another ride"
        onReset={() => {
          setDone(null)
          onDone?.(false)
        }}
      />
    )
  }

  return (
    <form
      onSubmit={submit}
      noValidate
      aria-labelledby="local-ride-title"
      className="relative rounded-[1.5rem] bg-white p-5 text-ink shadow-lift ring-1 ring-line sm:p-8"
    >
      <h2 id="local-ride-title" className="text-2xl">
        Request a local ride
      </h2>
      <p className="mt-1 text-ink-soft">Send your request — we confirm the fare and availability before your ride is booked.</p>

      <div className="mt-6 grid grid-cols-[1.25rem_1fr] gap-x-3">
        <div className="flex flex-col items-center pt-[2.7rem]" aria-hidden="true">
          <StartDot />
          <RouteConnector className="min-h-[5.1rem] flex-1" />
          <EndPin />
        </div>
        <div className="space-y-4">
          <AddressInput
            id="lr-pickupAddress"
            label="Pickup location"
            placeholder="Address, hotel or station"
            value={draft.pickupAddress}
            onChange={(address, placeId) => setDraft((d) => ({ ...d, pickupAddress: address, pickupPlaceId: placeId }))}
            error={errors.pickupAddress}
            required
          />
          {draft.additionalStops.map((s, i) => (
            <div key={i} className="flex items-end gap-2">
              <div className="flex-1">
                <AddressInput id={`lr-stop-${i}`} label={`Stop ${i + 1}`} placeholder="Address or place" value={s} onChange={(v) => setStop(i, v)} />
              </div>
              <button
                type="button"
                onClick={() => removeStop(i)}
                className="mb-1 grid h-11 w-11 place-items-center rounded-full text-ink-soft hover:bg-pavement hover:text-danger"
                aria-label={`Remove stop ${i + 1}`}
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>
          ))}
          <AddressInput
            id="lr-dropoffAddress"
            label="Drop-off location"
            placeholder="Where to?"
            value={draft.dropoffAddress}
            onChange={(address, placeId) => setDraft((d) => ({ ...d, dropoffAddress: address, dropoffPlaceId: placeId }))}
            error={errors.dropoffAddress}
            required
          />
          {draft.additionalStops.length < LIMITS.stops && (
            <button
              type="button"
              onClick={() => update('additionalStops', [...draft.additionalStops, ''])}
              className="inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-sm font-extrabold text-navy-900 hover:bg-pavement"
            >
              <Plus className="h-4 w-4" aria-hidden="true" /> Add a stop
            </button>
          )}
          {errors.additionalStops && <p className="field-error">{errors.additionalStops}</p>}
        </div>
      </div>

      {(routeState === 'ready' || routeState === 'loading' || fare) && (
        <div className="mt-5 flex flex-wrap gap-x-6 gap-y-2 rounded-xl bg-sky-50 px-4 py-3 text-sm" aria-live="polite">
          {routeState === 'loading' && <span className="text-ink-soft">Checking the route on Google Maps…</span>}
          {routeState === 'ready' && draft.routeDistanceMiles !== null && (
            <>
              <span className="inline-flex items-center gap-1.5 font-bold">
                <Ruler className="h-4 w-4 text-sky-700" aria-hidden="true" /> {formatMiles(draft.routeDistanceMiles)}
              </span>
              {draft.routeDurationMinutes !== null && (
                <span className="inline-flex items-center gap-1.5 font-bold">
                  <Car className="h-4 w-4 text-sky-700" aria-hidden="true" /> about {formatMinutes(draft.routeDurationMinutes)} driving
                </span>
              )}
              <span className="w-full text-xs text-ink-soft">Google Maps estimate for current traffic — the time on the day may differ.</span>
            </>
          )}
          {fare && (
            <p className="w-full border-t border-sky-200 pt-2">
              <span className="font-extrabold text-navy-900">
                Estimated fare: {formatPrice(fare.lowCents)}–{formatPrice(fare.highCents)}
              </span>
              <span className="block text-xs text-ink-soft">An estimate from our current rates. We confirm the final fare before your ride.</span>
            </p>
          )}
        </div>
      )}

      <div className="mt-5 grid grid-cols-2 gap-3">
        <DateTimeField
          id="lr-pickupDate"
          label="Pickup date"
          type="date"
          min={today}
          value={draft.pickupDate}
          onChange={(v) => update('pickupDate', v)}
          error={errors.pickupDate}
        />
        <DateTimeField
          id="lr-pickupTime"
          label="Pickup time"
          type="time"
          value={draft.pickupTime}
          onChange={(v) => update('pickupTime', v)}
          error={errors.pickupTime}
        />
      </div>
      <div className="mt-3">
        <AvailabilityNotice date={draft.pickupDate} time={draft.pickupTime} />
      </div>

      <div className="mt-5 grid gap-x-6 sm:grid-cols-2">
        <Counter
          id="lr-adults"
          label="Passengers"
          hint="Adults"
          value={draft.adults}
          min={1}
          max={LIMITS.adults[1]}
          onChange={(n) => update('adults', n)}
          error={errors.adults}
        />
        <Counter
          id="lr-children"
          label="Children"
          hint="Under 12"
          value={draft.children}
          min={0}
          max={LIMITS.children[1]}
          onChange={(n) => update('children', n)}
        />
        <Counter
          id="lr-luggage"
          label="Luggage"
          hint="Optional — bags or shopping"
          value={draft.luggage}
          min={0}
          max={LIMITS.luggage[1]}
          onChange={(n) => update('luggage', n)}
        />
      </div>

      <div className="mt-5 grid gap-4 sm:grid-cols-2">
        <TextField
          id="lr-fullName"
          label="Your name"
          autoComplete="name"
          value={draft.fullName}
          onChange={(v) => update('fullName', v)}
          error={errors.fullName}
        />
        <TextField
          id="lr-phone"
          label="Phone number"
          type="tel"
          autoComplete="tel"
          value={draft.phone}
          onChange={(v) => update('phone', v)}
          error={errors.phone}
          hint="We text or call to confirm."
        />
        <div className="sm:col-span-2">
          <TextField
            id="lr-email"
            label="Email"
            type="email"
            autoComplete="email"
            optional
            value={draft.email}
            onChange={(v) => update('email', v)}
            error={errors.email}
            hint="Add it if you’d like an email copy of your request."
          />
        </div>
        <div className="sm:col-span-2">
          <TextArea
            id="lr-notes"
            label="Additional instructions"
            value={draft.notes}
            onChange={(v) => update('notes', v)}
            maxLength={LIMITS.notes}
            error={errors.notes}
            placeholder="Building entrance, waiting time, child seat request…"
          />
        </div>
      </div>
      <Honeypot id="lr-company" value={honeypot} onChange={setHoneypot} />

      {formError && (
        <div ref={errorRef} tabIndex={-1} role="alert" className="mt-5 rounded-xl bg-[#fdecea] px-4 py-3 text-sm font-bold text-danger outline-none">
          {formError}
        </div>
      )}

      <div className="mt-6 flex flex-wrap items-center gap-3">
        {apiEnabled ? (
          <Button type="submit" size="lg" disabled={submitting} icon={<Send className="h-5 w-5" aria-hidden="true" />}>
            {submitting ? 'Sending…' : 'Request your fare'}
          </Button>
        ) : contact.whatsapp ? (
          <Button type="submit" size="lg" variant="whatsapp" icon={<MessageCircle className="h-5 w-5" aria-hidden="true" />}>
            Send request on WhatsApp
          </Button>
        ) : null}
        {apiEnabled && contact.whatsapp && (
          <ButtonAnchor
            variant="whatsapp"
            href={whatsappLink(contact.whatsapp, whatsappMessage)}
            target="_blank"
            rel="noopener noreferrer"
            icon={<MessageCircle className="h-5 w-5" aria-hidden="true" />}
          >
            WhatsApp instead
          </ButtonAnchor>
        )}
        {contact.phone && (
          <ButtonAnchor variant="outline" href={telHref(contact.phone)} icon={<Phone className="h-5 w-5" aria-hidden="true" />}>
            Call us
          </ButtonAnchor>
        )}
      </div>
      <p className="mt-3 text-sm text-ink-soft">
        This is a ride request, not a confirmed booking. One SUV serves all bookings, so every ride depends on availability.
      </p>
    </form>
  )
}
