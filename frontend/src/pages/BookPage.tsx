import { CircleAlert, Info, LoaderCircle, Mail, MessageCircle, Phone, Plus, Send, X } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { regionLabels, regionOrder } from '../content/destinations'
import { interests as interestList } from '../content/interests'
import { AddressInput } from '../components/booking/AddressInput'
import { AvailabilityNotice } from '../components/booking/AvailabilityNotice'
import { BookingSummary } from '../components/booking/BookingSummary'
import { Counter } from '../components/booking/Counter'
import { ChoiceChips, DateTimeField, Honeypot, TextArea, TextField } from '../components/booking/Fields'
import { RequestConfirmation } from '../components/booking/RequestConfirmation'
import { Stepper, bookingSteps } from '../components/booking/Stepper'
import { Button, ButtonAnchor } from '../components/ui/Button'
import { useSiteSettings } from '../hooks/SiteSettings'
import { usePageMeta } from '../hooks/usePageMeta'
import { useSessionState } from '../hooks/useSessionState'
import { apiEnabled, ApiError, createBooking, type BookingCreated } from '../lib/api'
import {
  airportDirectionLabels,
  airportNames,
  bookingTypes,
  emptyBooking,
  isMultiDayType,
  isRideType,
  LIMITS,
  nowInNewYork,
  paceLabels,
  primaryBookingTypes,
  validateAll,
  validateStep,
  type AirportCode,
  type AirportDirection,
  type BookingDraft,
  type BookingErrors,
  type BookingStep,
  type BookingType,
  type Interest,
  type TravelPace,
} from '../lib/booking'
import { cn } from '../lib/cn'
import { formatPhoneDisplay, telHref } from '../lib/phone'
import { buildWhatsAppBookingMessage, whatsappLink } from '../lib/whatsapp'

const STORAGE_KEY = 'gojerzy.booking.v2'

const fieldStep: Record<string, number> = {
  bookingType: 1,
  tourSlug: 1,
  experienceSlug: 1,
  tripType: 1,
  durationType: 1,
  tripDays: 1,
  pickupAddress: 1,
  dropoffAddress: 1,
  additionalStops: 1,
  pickupDate: 1,
  pickupTime: 1,
  returnDate: 1,
  returnTime: 1,
  airportCode: 1,
  airportDirection: 1,
  flightNumber: 1,
  destinations: 1,
  itinerary: 1,
  adults: 2,
  children: 2,
  luggage: 2,
  interests: 2,
  travelPace: 2,
  budget: 2,
  accommodation: 2,
  fullName: 3,
  email: 3,
  phone: 3,
  notes: 3,
}

/** v1 links used ?service=…; map them onto the new booking types. */
const LEGACY_SERVICE: Record<string, BookingType> = {
  airport: 'airport_transfer',
  local: 'local_ride',
  intercity: 'point_to_point',
  family_group: 'day_trip',
  private_tour: 'day_trip',
  hourly: 'day_trip',
  corporate_event: 'point_to_point',
}

function airportPrefill(code: AirportCode, direction: AirportDirection | ''): Partial<BookingDraft> {
  return {
    airportCode: code,
    airportDirection: direction,
    ...(direction === 'pickup' ? { pickupAddress: airportNames[code], pickupPlaceId: '' } : {}),
    ...(direction === 'dropoff' ? { dropoffAddress: airportNames[code], dropoffPlaceId: '' } : {}),
  }
}

type SubmitState = { state: 'idle' } | { state: 'sending' } | { state: 'error'; message: string }

export default function BookPage() {
  usePageMeta()
  const [params, setParams] = useSearchParams()
  const { contact, destinations, experiences } = useSiteSettings()
  const [draft, setDraft] = useSessionState<BookingDraft>(STORAGE_KEY, () => ({ ...emptyBooking }))
  const [step, setStep] = useState(1)
  const [maxReached, setMaxReached] = useState(1)
  const [errors, setErrors] = useState<BookingErrors>({})
  const [submit, setSubmit] = useState<SubmitState>({ state: 'idle' })
  const [confirmation, setConfirmation] = useState<{ booking: BookingDraft; result: BookingCreated; experienceName?: string } | null>(null)
  const [honeypot, setHoneypot] = useState('')
  const headingRef = useRef<HTMLHeadingElement>(null)
  const firstRender = useRef(true)

  // Prefill from links such as /book?type=two_day&tour=cape-may, /book?experience=…, or v1 /book?service=airport.
  useEffect(() => {
    if (params.size === 0) return
    const type = (params.get('type') as BookingType | null) ?? LEGACY_SERVICE[params.get('service') ?? ''] ?? null
    const tour = params.get('tour')
    const exp = experiences.find((e) => e.slug === params.get('experience'))
    const airport = (Object.keys(airportNames) as AirportCode[]).find((c) => c === params.get('airport'))
    const direction = (['pickup', 'dropoff'] as AirportDirection[]).find((x) => x === params.get('direction')) ?? ''
    setDraft((d) => {
      const bookingType: BookingType = exp?.bookingType ?? (type && type in bookingTypes ? type : d.bookingType)
      const ride = isRideType(bookingType)
      return {
        ...d,
        bookingType,
        experienceSlug: exp?.slug ?? (ride ? '' : d.experienceSlug),
        durationType: exp?.durationType ?? d.durationType,
        tourSlug: tour && destinations.some((x) => x.slug === tour) && !ride ? tour : ride ? '' : d.tourSlug,
        destinations: exp
          ? [...new Set(exp.days.flatMap((day) => day.stops.map((s) => s.destinationSlug)).filter((s): s is string => Boolean(s)))]
          : tour && !ride && !d.destinations.includes(tour)
            ? [...d.destinations, tour]
            : d.destinations,
        ...(params.get('pickup') ? { pickupAddress: params.get('pickup')!, pickupPlaceId: params.get('pickupPlace') ?? '' } : {}),
        ...(params.get('dropoff') ? { dropoffAddress: params.get('dropoff')!, dropoffPlaceId: params.get('dropoffPlace') ?? '' } : {}),
        ...(params.get('date') ? { pickupDate: params.get('date')! } : {}),
        ...(params.get('time') ? { pickupTime: params.get('time')! } : {}),
        ...(airport ? airportPrefill(airport, direction) : {}),
      }
    })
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

  const experience = experiences.find((e) => e.slug === draft.experienceSlug)
  const names = Object.fromEntries(destinations.map((d) => [d.slug, d.name]))
  const waMessage = buildWhatsAppBookingMessage(draft, { destinationNames: names, experienceName: experience?.name })
  const ride = isRideType(draft.bookingType)

  const setType = (t: BookingType) => {
    setDraft((d) => {
      const nowRide = isRideType(t)
      const wasAirport = d.bookingType === 'airport_transfer'
      return {
        ...d,
        bookingType: t,
        experienceSlug: nowRide ? '' : d.experienceSlug,
        // Airport addresses filled in automatically shouldn't leak into other trip types.
        ...(wasAirport && t !== 'airport_transfer'
          ? {
              pickupAddress: Object.values(airportNames).includes(d.pickupAddress) ? '' : d.pickupAddress,
              dropoffAddress: Object.values(airportNames).includes(d.dropoffAddress) ? '' : d.dropoffAddress,
            }
          : {}),
      }
    })
    setErrors({})
  }

  const setAirport = (code: AirportCode | '', direction: AirportDirection | '') => {
    setDraft((d) => {
      const name = code ? airportNames[code] : ''
      const isAirportName = (v: string) => Object.values(airportNames).includes(v)
      return {
        ...d,
        airportCode: code,
        airportDirection: direction,
        pickupAddress: direction === 'pickup' ? name : isAirportName(d.pickupAddress) ? '' : d.pickupAddress,
        dropoffAddress: direction === 'dropoff' ? name : isAirportName(d.dropoffAddress) ? '' : d.dropoffAddress,
        sightseeingAfterPickup: direction === 'pickup' ? d.sightseeingAfterPickup : false,
      }
    })
    setErrors((e) => ({ ...e, airportCode: undefined, airportDirection: undefined }))
  }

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
      setConfirmation({ booking: draft, result, experienceName: experience?.name })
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
    return (
      <RequestConfirmation
        booking={confirmation.booking}
        result={confirmation.result}
        experienceName={confirmation.experienceName}
        headingRef={headingRef}
        resetLabel="Make another request"
        onReset={() => setConfirmation(null)}
      />
    )
  }

  const today = nowInNewYork().date
  const errorCount = Object.values(errors).filter(Boolean).length
  const typeOptions = primaryBookingTypes.includes(draft.bookingType) ? primaryBookingTypes : [...primaryBookingTypes, draft.bookingType]

  return (
    <>
      <header className="bg-navy-900 pt-28 pb-24 text-white sm:pt-36">
        <div className="container-page">
          <h1 className="text-4xl text-white sm:text-5xl">Book a Private SUV Experience</h1>
          <p className="mt-3 max-w-2xl text-lg text-sky-100/90">
            Choose your trip, tell us the details, and we’ll check the SUV’s schedule and confirm the price with you. Nothing is booked until we confirm it.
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
              {
                [ride ? 'Where and when?' : 'What kind of trip?', 'Who’s traveling?', 'How can we reach you?', 'Check your request', 'Send your request'][
                  step - 1
                ]
              }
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
              <div className="mt-6 space-y-7">
                <fieldset>
                  <legend className="field-label">Choose your booking</legend>
                  <div className="mt-1 grid gap-2 sm:grid-cols-2">
                    {typeOptions.map((t) => {
                      const on = draft.bookingType === t
                      return (
                        <label
                          key={t}
                          className={cn(
                            'flex cursor-pointer flex-col rounded-xl p-4 ring-2 transition-colors has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-sky-500',
                            on ? 'bg-sky-50 ring-navy-900' : 'ring-line hover:ring-navy-600/40',
                          )}
                        >
                          <input
                            type="radio"
                            name="bookingType"
                            id={on ? 'bk-bookingType' : undefined}
                            className="sr-only"
                            checked={on}
                            onChange={() => setType(t)}
                          />
                          <span className="font-extrabold">{bookingTypes[t].label}</span>
                          <span className="text-sm text-ink-soft">{bookingTypes[t].description}</span>
                        </label>
                      )
                    })}
                  </div>
                  <p className="mt-2 text-sm text-ink-soft">
                    Just a quick ride around town?{' '}
                    <Link to="/local-rides" className="font-bold text-navy-900 underline decoration-sunset-500 decoration-2 underline-offset-4">
                      Request a local ride
                    </Link>
                    . Want to plan stop by stop?{' '}
                    <Link to="/plan-your-trip" className="font-bold text-navy-900 underline decoration-sunset-500 decoration-2 underline-offset-4">
                      Use the trip planner
                    </Link>
                    .
                  </p>
                </fieldset>

                {experience && !ride && (
                  <div className="flex items-start justify-between gap-3 rounded-xl bg-pavement px-4 py-3">
                    <p>
                      <span className="text-sm text-ink-soft">Experience</span>
                      <br />
                      <strong>{experience.name}</strong> · {experience.lengthLabel}
                    </p>
                    <button
                      type="button"
                      onClick={() => update('experienceSlug', '')}
                      className="rounded-full p-2 hover:bg-white"
                      aria-label="Remove the experience"
                    >
                      <X className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </div>
                )}

                {draft.bookingType === 'airport_transfer' && (
                  <div className="grid gap-5 sm:grid-cols-2">
                    <div>
                      <label htmlFor="bk-airportCode" className="field-label">
                        Airport
                      </label>
                      <select
                        id="bk-airportCode"
                        className="field-input"
                        value={draft.airportCode}
                        onChange={(e) => setAirport(e.target.value as AirportCode | '', draft.airportDirection)}
                        aria-invalid={errors.airportCode ? true : undefined}
                      >
                        <option value="">Choose an airport…</option>
                        {(Object.keys(airportNames) as AirportCode[]).map((c) => (
                          <option key={c} value={c}>
                            {airportNames[c]}
                          </option>
                        ))}
                      </select>
                      {errors.airportCode && <p className="field-error">{errors.airportCode}</p>}
                    </div>
                    <ChoiceChips
                      legend="Pickup or drop-off?"
                      name="bk-airportDirection"
                      options={(Object.keys(airportDirectionLabels) as AirportDirection[]).map((id) => ({ id, label: airportDirectionLabels[id] }))}
                      value={draft.airportDirection}
                      onChange={(v) => setAirport(draft.airportCode, v as AirportDirection)}
                      error={errors.airportDirection}
                    />
                  </div>
                )}

                {ride ? (
                  <div className="grid gap-5">
                    {!(draft.bookingType === 'airport_transfer' && draft.airportDirection === 'pickup') && (
                      <AddressInput
                        id="bk-pickupAddress"
                        label="Pickup address"
                        placeholder="Address, hotel or station"
                        value={draft.pickupAddress}
                        onChange={(a, id) => setDraft((d) => ({ ...d, pickupAddress: a, pickupPlaceId: id }))}
                        error={errors.pickupAddress}
                        required
                      />
                    )}
                    {!(draft.bookingType === 'airport_transfer' && draft.airportDirection === 'dropoff') && (
                      <AddressInput
                        id="bk-dropoffAddress"
                        label={draft.bookingType === 'airport_transfer' ? 'Destination address' : 'Drop-off address'}
                        placeholder="Where to?"
                        value={draft.dropoffAddress}
                        onChange={(a, id) => setDraft((d) => ({ ...d, dropoffAddress: a, dropoffPlaceId: id }))}
                        error={errors.dropoffAddress}
                        required
                      />
                    )}
                    {draft.bookingType !== 'airport_transfer' && (
                      <StopsEditor stops={draft.additionalStops} onChange={(v) => update('additionalStops', v)} error={errors.additionalStops} />
                    )}
                  </div>
                ) : (
                  <div className="grid gap-5">
                    <AddressInput
                      id="bk-pickupAddress"
                      label="Starting location"
                      placeholder="Hotel, home or airport"
                      value={draft.pickupAddress}
                      onChange={(a, id) => setDraft((d) => ({ ...d, pickupAddress: a, pickupPlaceId: id }))}
                      error={errors.pickupAddress}
                      hint="We pick you up here and bring you back at the end."
                      required
                    />
                    {draft.bookingType === 'day_trip' && (
                      <ChoiceChips
                        legend="How long?"
                        name="bk-durationType"
                        options={[
                          { id: 'half_day', label: 'Half day' },
                          { id: 'full_day', label: 'Full day' },
                        ]}
                        value={draft.durationType}
                        onChange={(v) => update('durationType', v as BookingDraft['durationType'])}
                      />
                    )}
                    {draft.bookingType === 'multi_day' && (
                      <div className="max-w-xs">
                        <Counter
                          id="bk-tripDays"
                          label="Number of days"
                          value={draft.tripDays}
                          min={2}
                          max={21}
                          onChange={(n) => update('tripDays', n)}
                          error={errors.tripDays}
                        />
                      </div>
                    )}
                    <DestinationChooser selected={draft.destinations} onChange={(v) => update('destinations', v)} />
                    <StopsEditor
                      stops={draft.additionalStops}
                      onChange={(v) => update('additionalStops', v)}
                      error={errors.additionalStops}
                      label="Other stops you’d like"
                    />
                  </div>
                )}

                <div className="grid gap-5 sm:grid-cols-2">
                  <DateTimeField
                    id="bk-pickupDate"
                    label={ride ? 'Pickup date' : isMultiDayType(draft.bookingType) ? 'First travel date' : 'Travel date'}
                    type="date"
                    min={today}
                    value={draft.pickupDate}
                    onChange={(v) => update('pickupDate', v)}
                    error={errors.pickupDate}
                  />
                  <DateTimeField
                    id="bk-pickupTime"
                    label={draft.bookingType === 'airport_transfer' && draft.airportDirection === 'pickup' ? 'Flight arrival time' : 'Pickup time'}
                    type="time"
                    value={draft.pickupTime}
                    onChange={(v) => update('pickupTime', v)}
                    error={errors.pickupTime}
                  />
                </div>
                <AvailabilityNotice date={draft.pickupDate} time={draft.pickupTime} />

                {(draft.bookingType === 'point_to_point' || draft.bookingType === 'local_ride') && (
                  <div className="space-y-4">
                    <ChoiceChips
                      legend="Trip"
                      name="bk-tripType"
                      options={[
                        { id: 'one_way', label: 'One way' },
                        { id: 'round_trip', label: 'Round trip' },
                      ]}
                      value={draft.tripType}
                      onChange={(v) => update('tripType', v as BookingDraft['tripType'])}
                    />
                    {draft.tripType === 'round_trip' && (
                      <div className="grid gap-5 sm:grid-cols-2">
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
                          label="Return time"
                          type="time"
                          value={draft.returnTime}
                          onChange={(v) => update('returnTime', v)}
                          error={errors.returnTime}
                        />
                      </div>
                    )}
                  </div>
                )}

                {draft.bookingType === 'airport_transfer' && (
                  <div className="grid gap-5">
                    <TextField
                      id="bk-flightNumber"
                      label="Flight number"
                      optional
                      value={draft.flightNumber}
                      onChange={(v) => update('flightNumber', v)}
                      error={errors.flightNumber}
                      hint="Helps us plan the pickup. We don’t track flights automatically — let us know about delays."
                      placeholder="UA 1234"
                    />
                    {draft.airportDirection === 'pickup' && (
                      <label className="flex cursor-pointer items-start gap-3 rounded-xl p-4 ring-1 ring-line">
                        <input
                          type="checkbox"
                          className="mt-1 h-5 w-5 accent-navy-900"
                          checked={draft.sightseeingAfterPickup}
                          onChange={(e) => update('sightseeingAfterPickup', e.target.checked)}
                        />
                        <span>
                          <span className="font-extrabold">Add sightseeing after pickup</span>
                          <span className="block text-sm text-ink-soft">
                            See a few sights on the way from the airport, when the schedule allows. We’ll plan it with you.
                          </span>
                        </span>
                      </label>
                    )}
                  </div>
                )}

                {isMultiDayType(draft.bookingType) && (
                  <div className="flex gap-3 rounded-[var(--radius-card)] bg-sky-50 p-5 text-sm text-navy-900 ring-1 ring-sky-200">
                    <Info className="mt-0.5 h-5 w-5 shrink-0 text-sky-700" aria-hidden="true" />
                    <div className="space-y-1.5">
                      <p className="font-extrabold">How multi-day trips work</p>
                      <p>
                        The same SUV and driver-host stay with you. Your driver keeps reasonable daily hours and rests overnight — we don’t offer unlimited
                        driving.
                      </p>
                      <p>The driver’s overnight arrangements are agreed with you. Your accommodation is arranged by you unless we agree otherwise.</p>
                      <p>Parking, tolls, attraction tickets and meals are listed separately. Final pricing and inclusions are confirmed individually.</p>
                    </div>
                  </div>
                )}
              </div>
            )}

            {step === 2 && (
              <div className="mt-6 space-y-7">
                <div className="grid gap-x-8 sm:grid-cols-2">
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
                    min={0}
                    max={LIMITS.children[1]}
                    onChange={(n) => update('children', n)}
                    error={errors.children}
                  />
                  <Counter
                    id="bk-luggage"
                    label="Luggage"
                    hint="Suitcases and large bags"
                    value={draft.luggage}
                    min={0}
                    max={LIMITS.luggage[1]}
                    onChange={(n) => update('luggage', n)}
                    error={errors.luggage}
                  />
                </div>
                <p className="rounded-xl bg-pavement px-4 py-3 text-sm text-ink-soft">
                  gojerzy is one private SUV. We confirm that everyone and everything fits before your trip is booked.
                </p>
                {!ride && (
                  <>
                    <ChoiceChips
                      legend="Travel preferences"
                      name="bk-interests"
                      multiple
                      options={interestList.map((i) => ({ id: i.id, label: i.label }))}
                      value={draft.interests}
                      onChange={(v) => update('interests', v as Interest[])}
                    />
                    <ChoiceChips
                      legend="Preferred pace"
                      name="bk-travelPace"
                      options={(Object.keys(paceLabels) as TravelPace[]).map((id) => ({ id, label: paceLabels[id] }))}
                      value={draft.travelPace}
                      onChange={(v) => update('travelPace', v as TravelPace)}
                    />
                    {isMultiDayType(draft.bookingType) && (
                      <TextField
                        id="bk-accommodation"
                        label="Accommodation"
                        optional
                        value={draft.accommodation}
                        onChange={(v) => update('accommodation', v)}
                        hint="Already booked, or would you like suggestions?"
                      />
                    )}
                    <TextField
                      id="bk-budget"
                      label="Budget preference"
                      optional
                      value={draft.budget}
                      onChange={(v) => update('budget', v)}
                      placeholder="e.g. mid-range"
                    />
                  </>
                )}
              </div>
            )}

            {step === 3 && (
              <div className="mt-6 grid gap-5">
                <TextField
                  id="bk-fullName"
                  label="Full name"
                  autoComplete="name"
                  value={draft.fullName}
                  onChange={(v) => update('fullName', v)}
                  error={errors.fullName}
                />
                <div className="grid gap-5 sm:grid-cols-2">
                  <TextField
                    id="bk-phone"
                    label="Phone"
                    type="tel"
                    autoComplete="tel"
                    value={draft.phone}
                    onChange={(v) => update('phone', v)}
                    error={errors.phone}
                    hint="Include the country code if outside the US."
                  />
                  <TextField
                    id="bk-email"
                    label="Email"
                    type="email"
                    autoComplete="email"
                    optional
                    value={draft.email}
                    onChange={(v) => update('email', v)}
                    error={errors.email}
                    hint="For an email copy and your quote."
                  />
                </div>
                <TextArea
                  id="bk-notes"
                  label="Special instructions"
                  rows={4}
                  maxLength={LIMITS.notes}
                  value={draft.notes}
                  onChange={(v) => update('notes', v)}
                  error={errors.notes}
                  placeholder="Child seats, accessibility needs, celebrations, places you’d love to see…"
                />
                <Honeypot id="bk-company" value={honeypot} onChange={setHoneypot} />
              </div>
            )}

            {step === 4 && (
              <div className="mt-6">
                <BookingSummary b={draft} onEdit={goTo} experienceName={experience?.name} />
              </div>
            )}

            {step === 5 && (
              <div className="mt-6 space-y-6">
                <div className="flex gap-3 rounded-[var(--radius-card)] bg-sky-50 p-5 ring-1 ring-sky-200">
                  <Info className="mt-0.5 h-5 w-5 shrink-0 text-sky-700" aria-hidden="true" />
                  <p className="text-navy-900">
                    <strong className="font-extrabold">This is a booking request, not a confirmed reservation.</strong> We’ll check the SUV’s schedule and
                    contact you to confirm the {ride ? 'fare and pickup details' : 'plan and your personalized quote'}. Your booking is confirmed only once we
                    approve it.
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
                      {submit.state === 'sending' ? 'Sending request…' : ride ? 'Submit booking request' : 'Request a Custom Quote'}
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
                      Send through WhatsApp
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

function StopsEditor({ stops, onChange, error, label = 'Extra stops' }: { stops: string[]; onChange: (v: string[]) => void; error?: string; label?: string }) {
  return (
    <div>
      {stops.length > 0 && <p className="field-label">{label}</p>}
      <div className="space-y-3">
        {stops.map((s, i) => (
          <div key={i} className="flex items-end gap-2">
            <div className="flex-1">
              <AddressInput
                id={`bk-stop-${i}`}
                label={`Stop ${i + 1}`}
                value={s}
                onChange={(v) => onChange(stops.map((x, j) => (j === i ? v : x)))}
                placeholder="Address or place"
              />
            </div>
            <button
              type="button"
              onClick={() => onChange(stops.filter((_, j) => j !== i))}
              className="mb-1 grid h-11 w-11 place-items-center rounded-full hover:bg-pavement hover:text-danger"
              aria-label={`Remove stop ${i + 1}`}
            >
              <X className="h-5 w-5" aria-hidden="true" />
            </button>
          </div>
        ))}
      </div>
      {stops.length < LIMITS.stops && (
        <button
          type="button"
          id="bk-additionalStops"
          onClick={() => onChange([...stops, ''])}
          className="mt-2 inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-sm font-extrabold text-navy-900 hover:bg-pavement"
        >
          <Plus className="h-4 w-4" aria-hidden="true" /> {stops.length ? 'Add another stop' : `Add ${label.toLowerCase()}`}
        </button>
      )}
      {error && <p className="field-error">{error}</p>}
    </div>
  )
}

function DestinationChooser({ selected, onChange }: { selected: string[]; onChange: (v: string[]) => void }) {
  const { destinations } = useSiteSettings()
  const [region, setRegion] = useState<(typeof regionOrder)[number]>(() => destinations.find((d) => d.slug === selected[0])?.region ?? 'new-jersey')
  const toggle = (slug: string) => onChange(selected.includes(slug) ? selected.filter((s) => s !== slug) : [...selected, slug])
  return (
    <fieldset>
      <legend className="field-label">Destinations</legend>
      <p className="field-hint -mt-1 mb-3">Choose any you’d like to include — or leave it to us and describe your ideas in the instructions.</p>
      <div className="mb-3 flex flex-wrap gap-1.5" role="group" aria-label="Region">
        {regionOrder.map((r) => (
          <button
            key={r}
            type="button"
            aria-pressed={region === r}
            onClick={() => setRegion(r)}
            className={cn('rounded-md px-3 py-1 text-sm font-extrabold', region === r ? 'bg-sky-700 text-white' : 'bg-pavement text-navy-900 hover:bg-sky-100')}
          >
            {regionLabels[r]}
          </button>
        ))}
      </div>
      <div className="flex flex-wrap gap-2">
        {destinations
          .filter((d) => d.region === region)
          .map((d) => {
            const on = selected.includes(d.slug)
            return (
              <label
                key={d.slug}
                className={cn(
                  'cursor-pointer rounded-full px-3.5 py-1.5 text-sm font-bold ring-2 has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-sky-500',
                  on ? 'bg-navy-900 text-white ring-navy-900' : 'bg-white ring-line hover:ring-navy-600/40',
                )}
              >
                <input type="checkbox" className="sr-only" checked={on} onChange={() => toggle(d.slug)} />
                {d.name}
              </label>
            )
          })}
      </div>
      {selected.length > 0 && (
        <p className="mt-2 text-sm text-ink-soft">Selected: {selected.map((s) => destinations.find((d) => d.slug === s)?.name ?? s).join(', ')}</p>
      )}
    </fieldset>
  )
}
