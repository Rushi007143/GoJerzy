import { CircleAlert, CircleCheck, Info, LoaderCircle, Mail, MessageCircle, Phone, Send } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { vehicles } from '../config/vehicles'
import { getDestination } from '../content/destinations'
import { serviceTypes, type ServiceType } from '../content/services'
import { AddressInput } from '../components/booking/AddressInput'
import { BookingSummary } from '../components/booking/BookingSummary'
import { Counter } from '../components/booking/Counter'
import { Stepper, bookingSteps } from '../components/booking/Stepper'
import { EndPin, RouteConnector, StartDot } from '../components/brand/RouteLine'
import { VehicleArt } from '../components/brand/VehicleArt'
import { Button, ButtonAnchor, ButtonLink } from '../components/ui/Button'
import { useSiteSettings } from '../hooks/SiteSettings'
import { usePageMeta } from '../hooks/usePageMeta'
import { useSessionState } from '../hooks/useSessionState'
import { apiEnabled, ApiError, createBooking, type BookingCreated } from '../lib/api'
import {
  emptyBooking,
  LIMITS,
  nowInNewYork,
  validateAll,
  validateStep,
  type BookingDraft,
  type BookingErrors,
  type BookingStep,
  type VehiclePreference,
} from '../lib/booking'
import { cn } from '../lib/cn'
import { formatPhoneDisplay, telHref } from '../lib/phone'
import { buildWhatsAppBookingMessage, whatsappLink } from '../lib/whatsapp'

const STORAGE_KEY = 'gojerzy.booking.v1'

const fieldStep: Record<string, number> = {
  serviceType: 1,
  tourSlug: 1,
  tripType: 1,
  pickupAddress: 1,
  dropoffAddress: 1,
  pickupDate: 1,
  pickupTime: 1,
  returnDate: 1,
  returnTime: 1,
  flightNumber: 1,
  adults: 2,
  children: 2,
  luggage: 2,
  vehiclePreference: 2,
  fullName: 3,
  email: 3,
  phone: 3,
  notes: 3,
}

type SubmitState = { state: 'idle' } | { state: 'sending' } | { state: 'error'; message: string }

export default function BookPage() {
  usePageMeta()
  const [params, setParams] = useSearchParams()
  const [draft, setDraft] = useSessionState<BookingDraft>(STORAGE_KEY, () => ({ ...emptyBooking }))
  const [step, setStep] = useState(1)
  const [maxReached, setMaxReached] = useState(1)
  const [errors, setErrors] = useState<BookingErrors>({})
  const [submit, setSubmit] = useState<SubmitState>({ state: 'idle' })
  const [confirmation, setConfirmation] = useState<{ booking: BookingDraft; result: BookingCreated } | null>(null)
  const [honeypot, setHoneypot] = useState('')
  const headingRef = useRef<HTMLHeadingElement>(null)
  const firstRender = useRef(true)

  // Prefill from links such as /book?service=airport&dropoff=JFK or the homepage quick form.
  useEffect(() => {
    if (params.size === 0) return
    const service = params.get('service')
    const tour = params.get('tour')
    const vehicle = params.get('vehicle')
    setDraft((d) => ({
      ...d,
      ...(service && service in serviceTypes ? { serviceType: service as ServiceType } : {}),
      ...(tour && getDestination(tour) ? { tourSlug: tour } : service && service !== 'private_tour' ? { tourSlug: '' } : {}),
      ...(params.get('pickup') ? { pickupAddress: params.get('pickup')!, pickupPlaceId: params.get('pickupPlace') ?? '' } : {}),
      ...(params.get('dropoff') ? { dropoffAddress: params.get('dropoff')!, dropoffPlaceId: params.get('dropoffPlace') ?? '' } : {}),
      ...(params.get('date') ? { pickupDate: params.get('date')! } : {}),
      ...(params.get('time') ? { pickupTime: params.get('time')! } : {}),
      ...(vehicle && vehicles.some((v) => v.id === vehicle) ? { vehiclePreference: vehicle as VehiclePreference } : {}),
    }))
    setParams({}, { replace: true })
  }, [])

  // Move focus to the step heading so screen-reader and keyboard users know where they are.
  useEffect(() => {
    if (firstRender.current) {
      firstRender.current = false
      return
    }
    headingRef.current?.focus()
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }, [step, confirmation])

  const update = <K extends keyof BookingDraft>(key: K, value: BookingDraft[K]) => {
    setDraft((d) => ({ ...d, [key]: value }))
    if (errors[key]) setErrors((e) => ({ ...e, [key]: undefined }))
  }

  const goTo = (n: number) => {
    setStep(n)
    setMaxReached((m) => Math.max(m, n))
    setSubmit({ state: 'idle' })
  }

  const next = () => {
    if (step <= 3) {
      const found = validateStep(step as BookingStep, draft)
      setErrors(found)
      const firstKey = Object.keys(found)[0]
      if (firstKey) {
        window.setTimeout(() => document.getElementById(`bk-${firstKey}`)?.focus(), 0)
        return
      }
    }
    goTo(step + 1)
  }

  const back = () => goTo(Math.max(1, step - 1))

  const tour = draft.tourSlug ? getDestination(draft.tourSlug) : undefined
  const { contact } = useSiteSettings()
  const waMessage = buildWhatsAppBookingMessage(draft, { tourName: tour?.name })

  const sendRequest = async () => {
    const found = validateAll(draft)
    if (Object.keys(found).length) {
      setErrors(found)
      goTo(Math.min(...Object.keys(found).map((k) => fieldStep[k] ?? 1)))
      return
    }
    setSubmit({ state: 'sending' })
    try {
      const result = await createBooking(draft, honeypot)
      setConfirmation({ booking: draft, result })
      setDraft({ ...emptyBooking })
      setStep(1)
      setMaxReached(1)
      setSubmit({ state: 'idle' })
    } catch (err) {
      if (err instanceof ApiError && Object.keys(err.fieldErrors).length) {
        setErrors(err.fieldErrors as BookingErrors)
        goTo(Math.min(...Object.keys(err.fieldErrors).map((k) => fieldStep[k] ?? 4)))
      }
      setSubmit({ state: 'error', message: err instanceof Error ? err.message : 'Your request could not be sent.' })
    }
  }

  if (confirmation) {
    return <Confirmation data={confirmation} headingRef={headingRef} onReset={() => setConfirmation(null)} />
  }

  const today = nowInNewYork().date
  const errorCount = Object.values(errors).filter(Boolean).length

  return (
    <>
      <header className="bg-navy-900 pb-24 pt-28 text-white sm:pt-36">
        <div className="container-page">
          <h1 className="text-4xl text-white sm:text-5xl">Book your ride</h1>
          <p className="mt-3 max-w-2xl text-lg text-sky-100/90">
            Tell us about your trip. We’ll check availability and confirm your fare and pickup details with you.
          </p>
        </div>
      </header>

      <div className="container-page -mt-16 pb-20 sm:pb-28">
        <div className="mx-auto max-w-3xl rounded-[1.5rem] bg-white p-5 shadow-lift ring-1 ring-line sm:p-10">
          <Stepper current={step} maxReached={maxReached} onJump={goTo} />

          <form
            noValidate
            onSubmit={(e) => {
              e.preventDefault()
              if (step < 5) next()
            }}
            className="mt-10"
          >
            <h2 ref={headingRef} tabIndex={-1} className="text-2xl outline-none sm:text-3xl">
              {['Where and when?', 'Who’s traveling?', 'How can we reach you?', 'Check your request', 'Send your request'][step - 1]}
            </h2>
            <p className="sr-only">
              Step {step} of {bookingSteps.length}
            </p>

            {errorCount > 0 && step <= 3 && (
              <div role="alert" className="mt-5 flex gap-2 rounded-xl bg-red-50 p-4 text-sm font-semibold text-danger">
                <CircleAlert className="h-5 w-5 shrink-0" aria-hidden="true" />
                Please fix {errorCount === 1 ? 'the highlighted field' : `the ${errorCount} highlighted fields`} to continue.
              </div>
            )}

            {step === 1 && (
              <div className="mt-6 space-y-6">
                <div className="grid gap-5 sm:grid-cols-2">
                  <div>
                    <label htmlFor="bk-serviceType" className="field-label">
                      Type of ride
                    </label>
                    <select
                      id="bk-serviceType"
                      value={draft.serviceType}
                      onChange={(e) => {
                        const v = e.target.value as ServiceType
                        setDraft((d) => ({ ...d, serviceType: v, tourSlug: v === 'private_tour' ? d.tourSlug : '' }))
                      }}
                      className="field-input"
                    >
                      {Object.entries(serviceTypes).map(([k, label]) => (
                        <option key={k} value={k}>
                          {label}
                        </option>
                      ))}
                    </select>
                    {tour && <p className="field-hint">Tour: {tour.name}</p>}
                  </div>
                  <fieldset>
                    <legend className="field-label">Trip</legend>
                    <div className="grid grid-cols-2 gap-1 rounded-[12px] bg-pavement p-1">
                      {(['one_way', 'round_trip'] as const).map((t) => (
                        <label
                          key={t}
                          className={cn(
                            'flex h-[2.6rem] cursor-pointer items-center justify-center rounded-[9px] text-sm font-extrabold transition-colors has-[:focus-visible]:outline has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-sunset-500',
                            draft.tripType === t ? 'bg-white text-navy-900 shadow-card' : 'text-ink-soft hover:text-navy-900',
                          )}
                        >
                          <input
                            type="radio"
                            name="tripType"
                            value={t}
                            checked={draft.tripType === t}
                            onChange={() => update('tripType', t)}
                            className="sr-only"
                          />
                          {t === 'one_way' ? 'One way' : 'Round trip'}
                        </label>
                      ))}
                    </div>
                  </fieldset>
                </div>

                <div className="grid grid-cols-[1.25rem_1fr] gap-x-3">
                  <div className="flex flex-col items-center pt-[2.7rem]">
                    <StartDot />
                    <RouteConnector className="h-[5.1rem]" />
                    <EndPin />
                  </div>
                  <div className="space-y-4">
                    <AddressInput
                      id="bk-pickupAddress"
                      label="Pickup address"
                      placeholder="Street address, hotel or airport"
                      value={draft.pickupAddress}
                      onChange={(v, id) => setDraft((d) => ({ ...d, pickupAddress: v, pickupPlaceId: id }))}
                      error={errors.pickupAddress}
                      required
                    />
                    <AddressInput
                      id="bk-dropoffAddress"
                      label="Destination address"
                      placeholder="Where are you going?"
                      value={draft.dropoffAddress}
                      onChange={(v, id) => setDraft((d) => ({ ...d, dropoffAddress: v, dropoffPlaceId: id }))}
                      error={errors.dropoffAddress}
                      required
                    />
                  </div>
                </div>

                <div className="grid gap-5 sm:grid-cols-2">
                  <DateTimeField
                    id="bk-pickupDate"
                    label="Pickup date"
                    type="date"
                    min={today}
                    value={draft.pickupDate}
                    onChange={(v) => update('pickupDate', v)}
                    error={errors.pickupDate}
                  />
                  <DateTimeField
                    id="bk-pickupTime"
                    label="Pickup time"
                    type="time"
                    value={draft.pickupTime}
                    onChange={(v) => update('pickupTime', v)}
                    error={errors.pickupTime}
                  />
                </div>

                {draft.tripType === 'round_trip' && (
                  <div className="grid gap-5 rounded-[var(--radius-card)] bg-pavement p-4 sm:grid-cols-2 sm:p-5">
                    <DateTimeField
                      id="bk-returnDate"
                      label="Return date"
                      type="date"
                      min={draft.pickupDate || today}
                      value={draft.returnDate}
                      onChange={(v) => update('returnDate', v)}
                      error={errors.returnDate}
                    />
                    <DateTimeField
                      id="bk-returnTime"
                      label="Return pickup time"
                      type="time"
                      value={draft.returnTime}
                      onChange={(v) => update('returnTime', v)}
                      error={errors.returnTime}
                    />
                  </div>
                )}

                {draft.serviceType === 'airport' && (
                  <div className="sm:w-1/2 sm:pr-2.5">
                    <label htmlFor="bk-flightNumber" className="field-label">
                      Flight number <span className="font-normal text-ink-faint">(optional)</span>
                    </label>
                    <input
                      id="bk-flightNumber"
                      value={draft.flightNumber}
                      onChange={(e) => update('flightNumber', e.target.value.toUpperCase())}
                      placeholder="e.g. UA 1234"
                      autoComplete="off"
                      aria-invalid={errors.flightNumber ? true : undefined}
                      aria-describedby={errors.flightNumber ? 'bk-flightNumber-error' : 'bk-flightNumber-hint'}
                      className="field-input"
                    />
                    {errors.flightNumber ? (
                      <p id="bk-flightNumber-error" className="field-error">
                        {errors.flightNumber}
                      </p>
                    ) : (
                      <p id="bk-flightNumber-hint" className="field-hint">
                        Helps us plan an airport pickup around your arrival.
                      </p>
                    )}
                  </div>
                )}

                <p className="flex gap-2 text-sm text-ink-soft">
                  <Info className="mt-0.5 h-4 w-4 shrink-0 text-sky-700" aria-hidden="true" />
                  All dates and times are New York / New Jersey local time (ET).
                </p>
              </div>
            )}

            {step === 2 && (
              <div className="mt-6 space-y-6">
                <div className="grid gap-3 sm:grid-cols-3">
                  <Counter
                    id="bk-adults"
                    label="Adults"
                    value={draft.adults}
                    min={LIMITS.adults[0]}
                    max={LIMITS.adults[1]}
                    onChange={(n) => update('adults', n)}
                    error={errors.adults}
                  />
                  <Counter
                    id="bk-children"
                    label="Children"
                    hint="Under 12"
                    value={draft.children}
                    min={LIMITS.children[0]}
                    max={LIMITS.children[1]}
                    onChange={(n) => update('children', n)}
                    error={errors.children}
                  />
                  <Counter
                    id="bk-luggage"
                    label="Bags"
                    hint="Suitcases & large bags"
                    value={draft.luggage}
                    min={LIMITS.luggage[0]}
                    max={LIMITS.luggage[1]}
                    onChange={(n) => update('luggage', n)}
                    error={errors.luggage}
                  />
                </div>
                <fieldset>
                  <legend className="field-label">Vehicle preference</legend>
                  <div className="grid gap-3 sm:grid-cols-3">
                    {[...vehicles.map((v) => ({ id: v.id as VehiclePreference, name: v.name })), { id: 'no_preference' as const, name: 'No preference' }].map(
                      (v) => (
                        <label
                          key={v.id}
                          className={cn(
                            'flex cursor-pointer flex-col items-center gap-2 rounded-[var(--radius-card)] p-4 text-center ring-2 transition-colors has-[:focus-visible]:outline has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-sunset-500',
                            draft.vehiclePreference === v.id ? 'bg-sky-50 ring-navy-900' : 'ring-line hover:ring-navy-600/40',
                          )}
                        >
                          <input
                            id={v.id === draft.vehiclePreference ? 'bk-vehiclePreference' : undefined}
                            type="radio"
                            name="vehiclePreference"
                            value={v.id}
                            checked={draft.vehiclePreference === v.id}
                            onChange={() => update('vehiclePreference', v.id)}
                            className="sr-only"
                          />
                          {v.id === 'no_preference' ? (
                            <span className="grid h-[3.4rem] place-items-center text-sm text-ink-faint">We’ll match your group</span>
                          ) : (
                            <VehicleArt type={v.id} className="h-[3.4rem] w-auto" />
                          )}
                          <span className="font-extrabold text-navy-900">{v.name}</span>
                        </label>
                      ),
                    )}
                  </div>
                  <p className="field-hint">Your final vehicle is confirmed with your booking, based on your group and luggage.</p>
                </fieldset>
              </div>
            )}

            {step === 3 && (
              <div className="mt-6 grid gap-5 sm:grid-cols-2">
                <div className="sm:col-span-2">
                  <TextField
                    id="bk-fullName"
                    label="Full name"
                    autoComplete="name"
                    value={draft.fullName}
                    onChange={(v) => update('fullName', v)}
                    error={errors.fullName}
                  />
                </div>
                <TextField
                  id="bk-email"
                  label="Email"
                  type="email"
                  autoComplete="email"
                  value={draft.email}
                  onChange={(v) => update('email', v)}
                  error={errors.email}
                />
                <TextField
                  id="bk-phone"
                  label="Phone number"
                  type="tel"
                  autoComplete="tel"
                  value={draft.phone}
                  onChange={(v) => update('phone', v)}
                  error={errors.phone}
                  hint="We may call or WhatsApp you to confirm."
                />
                <div className="sm:col-span-2">
                  <label htmlFor="bk-notes" className="field-label">
                    Special instructions <span className="font-normal text-ink-faint">(optional)</span>
                  </label>
                  <textarea
                    id="bk-notes"
                    rows={4}
                    value={draft.notes}
                    maxLength={LIMITS.notes}
                    onChange={(e) => update('notes', e.target.value)}
                    placeholder="Extra stops, children’s ages for seating, terminal, accessibility needs…"
                    aria-describedby="bk-notes-count"
                    className="field-input resize-y"
                  />
                  <p id="bk-notes-count" className="field-hint text-right">
                    {draft.notes.length}/{LIMITS.notes}
                  </p>
                </div>
                <div aria-hidden="true" className="absolute -left-[9999px] h-px w-px overflow-hidden">
                  <label htmlFor="bk-company">Company</label>
                  <input id="bk-company" tabIndex={-1} autoComplete="off" value={honeypot} onChange={(e) => setHoneypot(e.target.value)} />
                </div>
              </div>
            )}

            {step === 4 && (
              <div className="mt-6">
                <BookingSummary b={draft} onEdit={goTo} />
              </div>
            )}

            {step === 5 && (
              <div className="mt-6 space-y-6">
                <div className="flex gap-3 rounded-[var(--radius-card)] bg-sky-50 p-5 ring-1 ring-sky-200">
                  <Info className="mt-0.5 h-5 w-5 shrink-0 text-sky-700" aria-hidden="true" />
                  <p className="text-navy-900">
                    <strong className="font-extrabold">This is a booking request, not a confirmed ride.</strong> We’ll check availability and contact you to
                    confirm the fare and pickup details. Your ride is booked only once we approve it.
                  </p>
                </div>

                <div className="grid gap-3">
                  {apiEnabled && (
                    <Button
                      type="button"
                      size="lg"
                      onClick={sendRequest}
                      disabled={submit.state === 'sending'}
                      aria-busy={submit.state === 'sending'}
                      icon={
                        submit.state === 'sending' ? (
                          <LoaderCircle className="h-5 w-5 animate-spin" aria-hidden="true" />
                        ) : (
                          <Send className="h-5 w-5" aria-hidden="true" />
                        )
                      }
                    >
                      {submit.state === 'sending' ? 'Sending request…' : 'Submit booking request'}
                    </Button>
                  )}
                  {contact.whatsapp && (
                    <ButtonAnchor
                      variant="whatsapp"
                      size="lg"
                      href={whatsappLink(contact.whatsapp, waMessage)}
                      target="_blank"
                      rel="noopener noreferrer"
                      icon={<MessageCircle className="h-5 w-5" aria-hidden="true" />}
                    >
                      Book through WhatsApp
                    </ButtonAnchor>
                  )}
                  {contact.phone && (
                    <ButtonAnchor variant="outline" size="lg" href={telHref(contact.phone)} icon={<Phone className="h-5 w-5" aria-hidden="true" />}>
                      Call {formatPhoneDisplay(contact.phone)}
                    </ButtonAnchor>
                  )}
                  {!apiEnabled && !contact.whatsapp && !contact.phone && contact.email && (
                    <ButtonAnchor
                      size="lg"
                      href={`mailto:${contact.email}?subject=${encodeURIComponent('Booking request')}&body=${encodeURIComponent(waMessage.replace(/\*/g, ''))}`}
                      icon={<Mail className="h-5 w-5" aria-hidden="true" />}
                    >
                      Email your request
                    </ButtonAnchor>
                  )}
                </div>

                {!apiEnabled && !contact.whatsapp && !contact.phone && !contact.email && (
                  <p role="alert" className="rounded-xl bg-red-50 p-4 font-semibold text-danger">
                    Online booking isn’t available right now. Please try again later.
                  </p>
                )}

                {contact.whatsapp && <p className="text-sm text-ink-soft">WhatsApp opens with your trip details already typed — just press send.</p>}

                {submit.state === 'error' && (
                  <div role="alert" className="flex gap-2 rounded-xl bg-red-50 p-4 font-semibold text-danger">
                    <CircleAlert className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
                    <span>
                      {submit.message}
                      {(contact.whatsapp || contact.phone) && ' You can also send your request on WhatsApp or call us.'}
                    </span>
                  </div>
                )}
              </div>
            )}

            <div className="mt-10 flex items-center justify-between gap-3 border-t border-line pt-6">
              {step > 1 ? (
                <Button variant="ghost" onClick={back}>
                  Back
                </Button>
              ) : (
                <span />
              )}
              {step < 5 && (
                <Button type="submit" size="lg">
                  {step === 4 ? 'Looks right — continue' : 'Continue'}
                </Button>
              )}
            </div>
          </form>
        </div>
      </div>
    </>
  )
}

function DateTimeField({
  id,
  label,
  type,
  value,
  onChange,
  error,
  min,
}: {
  id: string
  label: string
  type: 'date' | 'time'
  value: string
  onChange: (v: string) => void
  error?: string
  min?: string
}) {
  return (
    <div>
      <label htmlFor={id} className="field-label">
        {label}
      </label>
      <input
        id={id}
        type={type}
        min={min}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? `${id}-error` : undefined}
        className="field-input"
      />
      {error && (
        <p id={`${id}-error`} className="field-error">
          {error}
        </p>
      )}
    </div>
  )
}

function TextField({
  id,
  label,
  value,
  onChange,
  error,
  hint,
  type = 'text',
  autoComplete,
}: {
  id: string
  label: string
  value: string
  onChange: (v: string) => void
  error?: string
  hint?: string
  type?: string
  autoComplete?: string
}) {
  const describedBy = error ? `${id}-error` : hint ? `${id}-hint` : undefined
  return (
    <div>
      <label htmlFor={id} className="field-label">
        {label}
      </label>
      <input
        id={id}
        type={type}
        autoComplete={autoComplete}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy}
        className="field-input"
      />
      {error ? (
        <p id={`${id}-error`} className="field-error">
          {error}
        </p>
      ) : (
        hint && (
          <p id={`${id}-hint`} className="field-hint">
            {hint}
          </p>
        )
      )}
    </div>
  )
}

function Confirmation({
  data,
  headingRef,
  onReset,
}: {
  data: { booking: BookingDraft; result: BookingCreated }
  headingRef: React.RefObject<HTMLHeadingElement | null>
  onReset: () => void
}) {
  const { contact } = useSiteSettings()
  const { booking, result } = data
  const tour = booking.tourSlug ? getDestination(booking.tourSlug) : undefined
  return (
    <>
      <header className="bg-navy-900 pb-24 pt-28 text-white sm:pt-36">
        <div className="container-page">
          <CircleCheck className="h-12 w-12 text-sky-400" aria-hidden="true" />
          <h1 ref={headingRef} tabIndex={-1} className="mt-4 text-4xl text-white outline-none sm:text-5xl">
            Request received
          </h1>
          <p className="mt-3 max-w-2xl text-lg text-sky-100/90">
            Thanks, {booking.fullName.split(' ')[0]}. Your request is with our team — it isn’t a confirmed booking yet.
          </p>
        </div>
      </header>
      <div className="container-page -mt-16 pb-20 sm:pb-28">
        <div className="mx-auto max-w-3xl rounded-[1.5rem] bg-white p-5 shadow-lift ring-1 ring-line sm:p-10" role="status">
          <div className="flex flex-col gap-4 rounded-[var(--radius-card)] bg-pavement p-5 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="text-sm font-bold text-ink-soft">Booking reference</p>
              <p className="mt-1 text-3xl font-black tracking-wide text-navy-900">{result.reference}</p>
            </div>
            <p className="max-w-xs text-sm text-ink-soft">Keep this reference handy if you need to contact us about this request.</p>
          </div>

          <h2 className="mt-8 text-2xl">What happens next</h2>
          <ol className="mt-4 space-y-3 text-ink-soft">
            <li className="flex gap-3">
              <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-navy-900 text-sm font-black text-white">1</span>
              We check availability for {booking.pickupDate ? 'your date and time' : 'your trip'}.
            </li>
            <li className="flex gap-3">
              <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-navy-900 text-sm font-black text-white">2</span>
              We contact you at {booking.email} or {booking.phone} to confirm the fare and pickup details.
            </li>
            <li className="flex gap-3">
              <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-sunset-500 text-sm font-black text-navy-950">3</span>
              Your ride is booked once we’ve confirmed it with you.
            </li>
          </ol>

          <div className="mt-8 flex flex-wrap gap-3">
            {contact.whatsapp && (
              <ButtonAnchor
                variant="whatsapp"
                href={whatsappLink(contact.whatsapp, buildWhatsAppBookingMessage(booking, { reference: result.reference, tourName: tour?.name }))}
                target="_blank"
                rel="noopener noreferrer"
                icon={<MessageCircle className="h-5 w-5" aria-hidden="true" />}
              >
                Follow up on WhatsApp
              </ButtonAnchor>
            )}
            <Button variant="outline" onClick={onReset}>
              Request another ride
            </Button>
            <ButtonLink to="/" variant="ghost">
              Back to homepage
            </ButtonLink>
          </div>

          <h2 className="mt-10 text-2xl">Your request</h2>
          <div className="mt-5">
            <BookingSummary b={booking} />
          </div>
        </div>
      </div>
    </>
  )
}
