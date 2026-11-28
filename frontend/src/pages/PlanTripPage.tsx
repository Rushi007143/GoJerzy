import { ArrowDown, ArrowUp, BedDouble, Coffee, Info, MapPin, MessageCircle, Plus, Send, Sparkles, Trash2, Utensils } from 'lucide-react'
import { useEffect, useMemo, useRef, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { regionLabels, regionOrder, type Destination } from '../content/destinations'
import type { Experience } from '../content/experiences'
import { interests as interestList } from '../content/interests'
import { AddressInput } from '../components/booking/AddressInput'
import { AvailabilityNotice } from '../components/booking/AvailabilityNotice'
import { Counter } from '../components/booking/Counter'
import { ChoiceChips, DateTimeField, Honeypot, TextArea, TextField } from '../components/booking/Fields'
import { RequestConfirmation } from '../components/booking/RequestConfirmation'
import { ContactButtons } from '../components/layout/ContactLinks'
import { TripMap, type MapPoint } from '../components/maps/TripMap'
import { Button } from '../components/ui/Button'
import { PageHero } from '../components/ui/PageHero'
import { useSiteSettings } from '../hooks/SiteSettings'
import { usePageMeta } from '../hooks/usePageMeta'
import { useSessionState } from '../hooks/useSessionState'
import { ApiError, apiEnabled, createBooking, type BookingCreated } from '../lib/api'
import {
  addDays,
  addMinutesToTime,
  emptyBooking,
  formatDateLong,
  formatTime12,
  LIMITS,
  newId,
  nowInNewYork,
  paceLabels,
  scheduleDay,
  validateAll,
  type BookingDraft,
  type BookingErrors,
  type Interest,
  type ItineraryDay,
  type ItineraryStop,
  type TravelPace,
} from '../lib/booking'
import { cn } from '../lib/cn'
import { formatMinutes, roughDriveMinutes, type LatLng } from '../lib/geo'
import { computeDrivingRoute, routesEnabled } from '../lib/googleRoutes'
import { planTrip, type TripLength } from '../lib/planner'
import { buildWhatsAppBookingMessage, whatsappLink } from '../lib/whatsapp'
import { photos } from '../content/images'

interface PlannerState {
  start: string
  startPlaceId: string
  selected: string[]
  length: TripLength
  customDays: number
  interests: Interest[]
  pace: TravelPace | ''
  days: ItineraryDay[]
  experienceSlug: string
  notice: string
}

const initialPlanner = (): PlannerState => ({
  start: '',
  startPlaceId: '',
  selected: [],
  length: 'full_day',
  customDays: 4,
  interests: [],
  pace: 'balanced',
  days: [],
  experienceSlug: '',
  notice: '',
})

const LENGTH_OPTIONS: { id: TripLength; label: string }[] = [
  { id: 'half_day', label: 'Half day' },
  { id: 'full_day', label: 'Full day' },
  { id: '2', label: '2 days' },
  { id: '3', label: '3 days' },
  { id: 'custom', label: 'Custom' },
]

const STOP_ICON: Record<ItineraryStop['kind'], typeof MapPin> = {
  pickup: MapPin,
  destination: MapPin,
  meal: Utensils,
  rest: BedDouble,
  custom: Coffee,
  dropoff: MapPin,
}

export default function PlanTripPage() {
  usePageMeta()
  const { destinations, experiences, serviceArea, contact } = useSiteSettings()
  const [params, setParams] = useSearchParams()
  const [plan, setPlan] = useSessionState<PlannerState>('gj-planner', initialPlanner)
  const [request, setRequest] = useSessionState<BookingDraft>('gj-planner-request', () => ({ ...emptyBooking, bookingType: 'custom_itinerary', adults: 2 }))
  const [errors, setErrors] = useState<BookingErrors>({})
  const [formError, setFormError] = useState('')
  const [honeypot, setHoneypot] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [done, setDone] = useState<{ booking: BookingDraft; result: BookingCreated; experienceName?: string } | null>(null)
  const doneHeading = useRef<HTMLHeadingElement>(null)
  const builderRef = useRef<HTMLElement>(null)
  const today = nowInNewYork().date

  const bySlug = useMemo(() => new Map(destinations.map((d) => [d.slug, d])), [destinations])
  const startPoint: LatLng = serviceArea.startingPoint
  const startName = plan.start.trim() || serviceArea.startingPoint.name

  const update = (patch: Partial<PlannerState>) => setPlan((p) => ({ ...p, ...patch }))
  const setDays = (fn: (days: ItineraryDay[]) => ItineraryDay[]) => setPlan((p) => ({ ...p, days: withRoughTravel(fn(p.days), bySlug, startPoint) }))

  const suggest = (state: PlannerState = plan) => {
    const result = planTrip(
      {
        startName: state.start.trim() || serviceArea.startingPoint.name,
        start: startPoint,
        selected: state.selected,
        length: state.length,
        customDays: state.customDays,
        interests: state.interests,
        pace: state.pace,
      },
      destinations,
    )
    const notice = [
      result.suggested.length ? `We suggested ${result.suggested.map((d) => d.name).join(', ')} based on your interests.` : '',
      result.leftOver.length ? `${result.leftOver.map((d) => d.name).join(', ')} didn’t fit — add a day or swap a stop.` : '',
    ]
      .filter(Boolean)
      .join(' ')
    setPlan((p) => ({
      ...state,
      days: result.days,
      selected: [...new Set([...state.selected, ...result.suggested.map((d) => d.slug)])],
      notice,
      experienceSlug: p.experienceSlug,
    }))
    requestAnimationFrame(() => builderRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }))
  }

  // Deep links: ?length=&interests= (homepage), ?add=slug (destination cards), ?experience=slug (experience pages).
  useEffect(() => {
    if (![...params.keys()].length) return
    const length = params.get('length') as TripLength | null
    const ints = (params.get('interests') ?? '').split(',').filter((i): i is Interest => interestList.some((x) => x.id === i))
    const add = params.get('add')
    const exp = params.get('experience')
    setParams({}, { replace: true })
    if (exp) {
      const e = experiences.find((x) => x.slug === exp)
      if (e) setPlan((p) => ({ ...p, ...fromExperience(e, bySlug, startPoint, p.start.trim() || serviceArea.startingPoint.name) }))
      return
    }
    if (add && bySlug.has(add)) {
      setPlan((p) => {
        const selected = p.selected.includes(add) ? p.selected : [...p.selected, add]
        if (!p.days.length) return { ...p, selected }
        const d = bySlug.get(add)!
        const days = [...p.days]
        const last = { ...days[days.length - 1] }
        const at = Math.max(1, last.stops.length - 1)
        last.stops = [...last.stops.slice(0, at), destinationStop(d), ...last.stops.slice(at)]
        days[days.length - 1] = last
        return { ...p, selected, days: withRoughTravel(days, bySlug, startPoint) }
      })
      return
    }
    if (length || ints.length) {
      const next = {
        ...plan,
        length: length && LENGTH_OPTIONS.some((l) => l.id === length) ? length : plan.length,
        interests: ints.length ? ints : plan.interests,
      }
      suggest(next)
    }
  }, [params])

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    setFormError('')
    const draft: BookingDraft = {
      ...request,
      bookingType: 'custom_itinerary',
      // No start given: plan from our base and confirm the exact pickup with the customer.
      pickupAddress: plan.start.trim() || `${serviceArea.startingPoint.name} (exact pickup to confirm)`,
      pickupPlaceId: plan.startPlaceId,
      pickupTime: plan.days[0]?.startTime || '09:00',
      itinerary: plan.days,
      destinations: [...new Set(plan.days.flatMap((d) => d.stops.map((s) => s.destinationSlug).filter((s): s is string => Boolean(s))))],
      interests: plan.interests,
      travelPace: plan.pace,
      experienceSlug: plan.experienceSlug,
    }
    const found = validateAll(draft)
    setErrors(found)
    if (Object.keys(found).length) {
      setFormError(found.itinerary ?? found.pickupAddress ?? 'Please check the highlighted fields.')
      return
    }
    if (!apiEnabled) {
      if (contact.whatsapp)
        window.open(
          whatsappLink(
            contact.whatsapp,
            buildWhatsAppBookingMessage(draft, { destinationNames: Object.fromEntries(destinations.map((d) => [d.slug, d.name])) }),
          ),
          '_blank',
          'noopener',
        )
      return
    }
    setSubmitting(true)
    try {
      const result = await createBooking(draft, honeypot)
      setDone({ booking: draft, result, experienceName: experiences.find((x) => x.slug === plan.experienceSlug)?.name })
      window.scrollTo({ top: 0 })
      requestAnimationFrame(() => doneHeading.current?.focus())
    } catch (err) {
      if (err instanceof ApiError) {
        setErrors(err.fieldErrors as BookingErrors)
        setFormError(err.message)
      } else setFormError('Something went wrong. Please try again, or message us on WhatsApp.')
    } finally {
      setSubmitting(false)
    }
  }

  if (done) {
    return (
      <RequestConfirmation
        booking={done.booking}
        result={done.result}
        experienceName={done.experienceName}
        headingRef={doneHeading}
        resetLabel="Plan another trip"
        onReset={() => {
          setDone(null)
          setPlan(initialPlanner())
        }}
      />
    )
  }

  const totalDays = plan.days.length
  const dayStarts = dayStartPoints(plan.days, bySlug, startPoint)
  return (
    <>
      <PageHero
        crumbs={[{ label: 'Home', to: '/' }, { label: 'Plan your trip' }]}
        title="Plan Your Perfect Journey"
        intro="Discover more. We plan. You explore. Tell us what you’d love to do — we suggest a day-by-day plan you can change however you like, then send it to us as one request."
        photo={photos.openRoad}
      />

      {/* Step 1 — about the trip */}
      <section aria-labelledby="about-trip" className="container-page py-14 sm:py-20">
        <div className="grid gap-10 lg:grid-cols-[1fr_20rem] lg:gap-14">
          <div className="rounded-[1.5rem] bg-white p-5 shadow-card ring-1 ring-line sm:p-8">
            <h2 id="about-trip" className="text-2xl sm:text-3xl">
              1. Tell us about your trip
            </h2>
            <div className="mt-6 grid gap-6">
              <AddressInput
                id="pl-start"
                label="Where would you like to start?"
                placeholder={`Hotel, home or airport — or leave blank for ${serviceArea.startingPoint.name}`}
                value={plan.start}
                onChange={(start, startPlaceId) => update({ start, startPlaceId })}
                error={errors.pickupAddress}
              />
              <DestinationPicker destinations={destinations} selected={plan.selected} onChange={(selected) => update({ selected })} />
              <div>
                <ChoiceChips
                  legend="How many days do you have?"
                  name="pl-length"
                  options={LENGTH_OPTIONS}
                  value={plan.length}
                  onChange={(v) => update({ length: v as TripLength })}
                />
                {plan.length === 'custom' && (
                  <div className="mt-3 max-w-xs">
                    <Counter id="pl-customDays" label="Number of days" value={plan.customDays} min={2} max={21} onChange={(n) => update({ customDays: n })} />
                  </div>
                )}
              </div>
              <div className="grid gap-x-6 sm:grid-cols-2">
                <Counter
                  id="pl-adults"
                  label="Adults"
                  value={request.adults}
                  min={1}
                  max={LIMITS.adults[1]}
                  onChange={(n) => setRequest((r) => ({ ...r, adults: n }))}
                />
                <Counter
                  id="pl-children"
                  label="Children"
                  hint="Under 12"
                  value={request.children}
                  min={0}
                  max={LIMITS.children[1]}
                  onChange={(n) => setRequest((r) => ({ ...r, children: n }))}
                />
              </div>
              <ChoiceChips
                legend="Preferred travel experience"
                name="pl-interests"
                multiple
                options={interestList.map((i) => ({ id: i.id, label: i.label }))}
                value={plan.interests}
                onChange={(v) => update({ interests: v as Interest[] })}
              />
              <ChoiceChips
                legend="Preferred pace"
                name="pl-pace"
                options={(Object.keys(paceLabels) as TravelPace[]).map((id) => ({ id, label: paceLabels[id] }))}
                value={plan.pace}
                onChange={(v) => update({ pace: v as TravelPace })}
              />
            </div>
            <Button className="mt-8" size="lg" onClick={() => suggest()} icon={<Sparkles className="h-5 w-5" aria-hidden="true" />}>
              Suggest my itinerary
            </Button>
            <p className="mt-3 text-sm text-ink-soft">
              Suggestions come from our own destination guide, matched to your interests and time — not AI. You can change everything.
            </p>
          </div>
          <aside className="space-y-5">
            <div className="rounded-[var(--radius-card)] bg-pavement p-6">
              <h2 className="text-xl">Prefer a ready-made plan?</h2>
              <ul className="mt-3 space-y-2">
                {experiences.slice(0, 6).map((e) => (
                  <li key={e.slug}>
                    <button
                      type="button"
                      className="text-left font-bold text-navy-900 underline decoration-sunset-500 decoration-2 underline-offset-4 hover:decoration-navy-900"
                      onClick={() => {
                        setPlan((p) => ({ ...p, ...fromExperience(e, bySlug, startPoint, startName) }))
                        requestAnimationFrame(() => builderRef.current?.scrollIntoView({ behavior: 'smooth' }))
                      }}
                    >
                      {e.name}
                    </button>{' '}
                    <span className="text-sm text-ink-soft">· {e.lengthLabel}</span>
                  </li>
                ))}
              </ul>
            </div>
            <MultiDayNotes />
          </aside>
        </div>
      </section>

      {/* Step 2 — the builder */}
      <section id="builder" ref={builderRef} aria-labelledby="builder-title" className="scroll-mt-20 bg-pavement py-14 sm:py-20">
        <div className="container-page">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <h2 id="builder-title" className="text-2xl sm:text-3xl">
                2. Shape your itinerary
              </h2>
              <p className="mt-2 max-w-2xl text-ink-soft">
                Reorder stops, move them between days, add meals and rest breaks, and adjust the times. We don’t guarantee every stop fits on the day — we’ll
                fine-tune the plan with you.
              </p>
            </div>
            {totalDays > 0 && (
              <Button
                variant="outline"
                onClick={() => setDays((d) => [...d, { id: newId(), title: '', startTime: '09:00', stops: [pickupStop(startName), dropoffStop(startName)] }])}
                icon={<Plus className="h-4 w-4" aria-hidden="true" />}
              >
                Add a day
              </Button>
            )}
          </div>
          {plan.notice && (
            <p className="mt-5 flex gap-2 rounded-xl bg-white px-4 py-3 text-sm ring-1 ring-line" role="status">
              <Info className="mt-0.5 h-4 w-4 shrink-0 text-sky-700" aria-hidden="true" /> {plan.notice}
            </p>
          )}
          {totalDays === 0 ? (
            <div className="mt-8 rounded-[var(--radius-card)] border-2 border-dashed border-line bg-white p-8 text-center">
              <p className="text-lg font-bold">Your itinerary will appear here.</p>
              <p className="mt-1 text-ink-soft">Fill in step 1 and choose “Suggest my itinerary”, pick a ready-made plan, or start from a blank day.</p>
              <Button
                className="mt-5"
                variant="outline"
                onClick={() => setDays(() => [{ id: newId(), title: '', startTime: '09:00', stops: [pickupStop(startName), dropoffStop(startName)] }])}
              >
                Start with a blank day
              </Button>
            </div>
          ) : (
            <div className="mt-8 space-y-8">
              {plan.days.map((day, i) => (
                <DayCard
                  key={day.id}
                  day={day}
                  index={i}
                  total={totalDays}
                  date={request.pickupDate ? addDays(request.pickupDate, i) : ''}
                  bySlug={bySlug}
                  destinations={destinations}
                  startPoint={startPoint}
                  dayStart={dayStarts[i] ?? startPoint}
                  startAddress={plan.start.trim()}
                  onChange={(next) => setDays((days) => days.map((d) => (d.id === day.id ? next : d)))}
                  onRemove={() => setDays((days) => days.filter((d) => d.id !== day.id))}
                  onMoveStop={(stopId, toDay) =>
                    setDays((days) => {
                      const stop = days[i].stops.find((s) => s.id === stopId)
                      if (!stop) return days
                      return days.map((d, j) => {
                        if (j === i) return { ...d, stops: d.stops.filter((s) => s.id !== stopId) }
                        if (j === toDay) {
                          const at = Math.max(1, d.stops.length - 1)
                          return { ...d, stops: [...d.stops.slice(0, at), stop, ...d.stops.slice(at)] }
                        }
                        return d
                      })
                    })
                  }
                />
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Step 3 — send */}
      <section aria-labelledby="send-title" className="container-page py-14 sm:py-20">
        <form onSubmit={submit} noValidate className="mx-auto max-w-3xl rounded-[1.5rem] bg-white p-5 shadow-card ring-1 ring-line sm:p-8">
          <h2 id="send-title" className="text-2xl sm:text-3xl">
            3. Send your plan
          </h2>
          <p className="mt-2 text-ink-soft">
            We check the SUV’s schedule, refine the plan with you and send a personalized quote. Nothing is booked until we confirm it together.
          </p>
          <div className="mt-6 grid gap-4 sm:grid-cols-2">
            <DateTimeField
              id="pl-pickupDate"
              label={totalDays > 1 ? 'First travel date' : 'Travel date'}
              type="date"
              min={today}
              value={request.pickupDate}
              onChange={(v) => setRequest((r) => ({ ...r, pickupDate: v }))}
              error={errors.pickupDate}
            />
            <div className="self-end text-sm text-ink-soft">
              {request.pickupDate && totalDays > 1 && (
                <p>
                  {formatDateLong(request.pickupDate)} – {formatDateLong(addDays(request.pickupDate, totalDays - 1))}
                </p>
              )}
              {plan.days[0] && <p>Day 1 starts at {formatTime12(plan.days[0].startTime || '09:00')} — change it in the itinerary.</p>}
            </div>
            <div className="sm:col-span-2">
              <AvailabilityNotice date={request.pickupDate} time={plan.days[0]?.startTime ?? ''} />
            </div>
            <Counter
              id="pl-luggage"
              label="Luggage"
              hint="Bags for the whole trip"
              value={request.luggage}
              min={0}
              max={LIMITS.luggage[1]}
              onChange={(n) => setRequest((r) => ({ ...r, luggage: n }))}
            />
            <div />
            {totalDays > 1 && (
              <div className="sm:col-span-2">
                <TextField
                  id="pl-accommodation"
                  label="Accommodation"
                  optional
                  value={request.accommodation}
                  onChange={(v) => setRequest((r) => ({ ...r, accommodation: v }))}
                  hint="Already booked somewhere, or would you like suggestions?"
                />
              </div>
            )}
            <TextField
              id="pl-budget"
              label="Budget preference"
              optional
              value={request.budget}
              onChange={(v) => setRequest((r) => ({ ...r, budget: v }))}
              placeholder="e.g. mid-range"
            />
            <div />
            <TextField
              id="pl-fullName"
              label="Your name"
              autoComplete="name"
              value={request.fullName}
              onChange={(v) => setRequest((r) => ({ ...r, fullName: v }))}
              error={errors.fullName}
            />
            <TextField
              id="pl-phone"
              label="Phone number"
              type="tel"
              autoComplete="tel"
              value={request.phone}
              onChange={(v) => setRequest((r) => ({ ...r, phone: v }))}
              error={errors.phone}
            />
            <div className="sm:col-span-2">
              <TextField
                id="pl-email"
                label="Email"
                type="email"
                autoComplete="email"
                optional
                value={request.email}
                onChange={(v) => setRequest((r) => ({ ...r, email: v }))}
                error={errors.email}
                hint="For an email copy of your plan and your quote."
              />
            </div>
            <div className="sm:col-span-2">
              <TextArea
                id="pl-notes"
                label="Additional requests"
                value={request.notes}
                maxLength={LIMITS.notes}
                onChange={(v) => setRequest((r) => ({ ...r, notes: v }))}
                error={errors.notes}
                placeholder="Celebrations, accessibility needs, child seats, places you’d love to eat…"
              />
            </div>
          </div>
          <Honeypot id="pl-company" value={honeypot} onChange={setHoneypot} />
          {formError && (
            <p role="alert" className="mt-5 rounded-xl bg-[#fdecea] px-4 py-3 text-sm font-bold text-danger">
              {formError}
            </p>
          )}
          <div className="mt-6 flex flex-wrap gap-3">
            {apiEnabled ? (
              <Button type="submit" size="lg" disabled={submitting} icon={<Send className="h-5 w-5" aria-hidden="true" />}>
                {submitting ? 'Sending…' : 'Request a Custom Quote'}
              </Button>
            ) : contact.whatsapp ? (
              <Button type="submit" size="lg" variant="whatsapp" icon={<MessageCircle className="h-5 w-5" aria-hidden="true" />}>
                Send my plan on WhatsApp
              </Button>
            ) : null}
            <ContactButtons className="contents" whatsappText="Hello gojerzy! I’d like help planning a trip." />
          </div>
        </form>
      </section>
    </>
  )
}

/* ── Helpers ───────────────────────────────────────────── */

const pickupStop = (name: string): ItineraryStop => ({
  id: newId(),
  kind: 'pickup',
  name,
  destinationSlug: null,
  durationMinutes: 0,
  travelMinutesBefore: null,
  fixedTime: '',
  notes: '',
})
const dropoffStop = (name: string): ItineraryStop => ({
  id: newId(),
  kind: 'dropoff',
  name: `Back to ${name}`,
  destinationSlug: null,
  durationMinutes: 0,
  travelMinutesBefore: null,
  fixedTime: '',
  notes: '',
})
const destinationStop = (d: Destination): ItineraryStop => ({
  id: newId(),
  kind: 'destination',
  name: d.name,
  destinationSlug: d.slug,
  durationMinutes: d.visitMinutes,
  travelMinutesBefore: null,
  fixedTime: '',
  notes: '',
})

function fromExperience(e: Experience, bySlug: Map<string, Destination>, start: LatLng, startName: string): Partial<PlannerState> {
  const days: ItineraryDay[] = e.days.map((d) => ({
    id: newId(),
    title: d.title,
    startTime: '09:00',
    stops: [
      pickupStop(startName),
      ...d.stops
        .filter((s) => !s.optional)
        .map<ItineraryStop>((s) => ({
          id: newId(),
          kind: /lunch|dinner|breakfast/i.test(s.name) ? 'meal' : s.destinationSlug ? 'destination' : 'custom',
          name: s.name,
          destinationSlug: s.destinationSlug ?? null,
          durationMinutes: s.durationMinutes ?? 60,
          travelMinutesBefore: null,
          fixedTime: '',
          notes: s.note ?? '',
        })),
      dropoffStop(startName),
    ],
  }))
  const selected = [...new Set(e.days.flatMap((d) => d.stops.map((s) => s.destinationSlug)).filter((s): s is string => Boolean(s)))]
  return {
    days: withRoughTravel(days, bySlug, start),
    selected,
    experienceSlug: e.slug,
    length: e.minDays === 1 ? (e.durationType === 'half_day' ? 'half_day' : 'full_day') : e.minDays === 2 ? '2' : e.minDays === 3 ? '3' : 'custom',
    customDays: Math.max(2, e.minDays),
    notice: `Loaded “${e.name}”. Optional stops are left out — add them back below if you like.`,
  }
}

/** Where a stop is on the map: its destination, the day's start for pickups, the trip start for drop-offs. Meals and breaks stay where you are. */
function locate(s: ItineraryStop, bySlug: Map<string, Destination>, start: LatLng, dayStart: LatLng): LatLng | null {
  if (s.kind === 'pickup') return dayStart
  if (s.kind === 'dropoff') return start
  const d = s.destinationSlug ? bySlug.get(s.destinationSlug) : undefined
  return d && d.lat !== null && d.lng !== null ? { lat: d.lat, lng: d.lng } : null
}

/** Each day starts from the trip start, or from where the previous day ended when it ended with an overnight stay. */
function dayStartPoints(days: ItineraryDay[], bySlug: Map<string, Destination>, start: LatLng): LatLng[] {
  const out: LatLng[] = []
  let next = start
  for (const day of days) {
    out.push(next)
    let here = next
    for (const s of day.stops) here = locate(s, bySlug, start, here) ?? here
    next = day.stops[day.stops.length - 1]?.kind === 'rest' ? here : start
  }
  return out
}

/** Fills in rough drive times between located stops (replaced by Google Maps times when available). */
function withRoughTravel(days: ItineraryDay[], bySlug: Map<string, Destination>, start: LatLng): ItineraryDay[] {
  const starts = dayStartPoints(days, bySlug, start)
  return days.map((day, di) => {
    let here: LatLng = starts[di]
    const stops = day.stops.map((s, i) => {
      if (i === 0) return { ...s, travelMinutesBefore: null }
      const at = locate(s, bySlug, start, starts[di])
      if (!at) return { ...s, travelMinutesBefore: s.kind === 'meal' || s.kind === 'custom' ? 10 : s.kind === 'rest' ? 15 : (s.travelMinutesBefore ?? 15) }
      const t = roughDriveMinutes(here, at)
      here = at
      return { ...s, travelMinutesBefore: t }
    })
    return { ...day, stops }
  })
}

function DestinationPicker({ destinations, selected, onChange }: { destinations: Destination[]; selected: string[]; onChange: (v: string[]) => void }) {
  const [region, setRegion] = useState<(typeof regionOrder)[number]>('new-jersey')
  const toggle = (slug: string) => onChange(selected.includes(slug) ? selected.filter((s) => s !== slug) : [...selected, slug])
  const list = destinations.filter((d) => d.region === region)
  return (
    <fieldset>
      <legend className="field-label">What destinations would you like to explore?</legend>
      <p className="field-hint -mt-1 mb-3">Pick as many as you like — or none, and we’ll suggest some.</p>
      <div className="mb-3 flex flex-wrap gap-1.5" role="group" aria-label="Region">
        {regionOrder.map((r) => (
          <button
            key={r}
            type="button"
            aria-pressed={region === r}
            onClick={() => setRegion(r)}
            className={cn('rounded-md px-3 py-1 text-sm font-extrabold', region === r ? 'bg-sky-700 text-white' : 'bg-pavement text-navy-900 hover:bg-sky-100')}
          >
            {regionLabels[r]} <span className="font-normal">({destinations.filter((d) => d.region === r && selected.includes(d.slug)).length})</span>
          </button>
        ))}
      </div>
      <div className="flex flex-wrap gap-2">
        {list.map((d) => {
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
      {selected.length > 0 && <p className="mt-2 text-sm text-ink-soft">{selected.length} selected</p>}
    </fieldset>
  )
}

function MultiDayNotes() {
  return (
    <div className="rounded-[var(--radius-card)] p-6 ring-1 ring-line">
      <h2 className="text-xl">Planning more than one day?</h2>
      <ul className="mt-3 list-disc space-y-2 pl-5 text-sm text-ink-soft">
        <li>The same SUV and driver-host stay with your trip.</li>
        <li>Your driver keeps to reasonable daily hours and rests overnight — we never promise unlimited driving.</li>
        <li>Overnight arrangements for the driver are agreed with you and shown in your quote.</li>
        <li>Your own accommodation is arranged by you unless we agree otherwise.</li>
        <li>Parking, tolls, attraction tickets and meals are listed separately in your quote.</li>
        <li>Final pricing and inclusions are confirmed individually for each trip.</li>
      </ul>
    </div>
  )
}

function DayCard({
  day,
  index,
  total,
  date,
  bySlug,
  destinations,
  startPoint,
  dayStart,
  startAddress,
  onChange,
  onRemove,
  onMoveStop,
}: {
  day: ItineraryDay
  index: number
  total: number
  date: string
  bySlug: Map<string, Destination>
  destinations: Destination[]
  startPoint: LatLng
  dayStart: LatLng
  startAddress: string
  onChange: (d: ItineraryDay) => void
  onRemove: () => void
  onMoveStop: (stopId: string, toDay: number) => void
}) {
  const { serviceArea } = useSiteSettings()
  const [googleTimes, setGoogleTimes] = useState<Record<string, number> | null>(null)
  const located = day.stops.map((s) => ({ s, at: locate(s, bySlug, startPoint, dayStart) }))
  const mapPoints: MapPoint[] = located.filter((x): x is { s: ItineraryStop; at: LatLng } => Boolean(x.at)).map(({ s, at }) => ({ ...at, name: s.name }))
  const routeKey = JSON.stringify(mapPoints.map((p) => [p.lat, p.lng]))

  // Replace rough drive times with Google Maps times when configured.
  useEffect(() => {
    if (!routesEnabled || mapPoints.length < 2) {
      setGoogleTimes(null)
      return
    }
    let live = true
    const usesStartAddress = (st: ItineraryStop) => Boolean(startAddress) && (st.kind === 'dropoff' || (st.kind === 'pickup' && index === 0))
    const pts = located.filter((x) => x.at).map(({ s: st, at }) => (usesStartAddress(st) ? startAddress : { lat: at!.lat, lng: at!.lng }))
    computeDrivingRoute(pts).then((r) => {
      if (!live || !r || r.legs.length !== mapPoints.length - 1) return
      const ids = located.filter((x) => x.at).map((x) => x.s.id)
      setGoogleTimes(Object.fromEntries(r.legs.map((l, i) => [ids[i + 1], l.durationMinutes])))
    })
    return () => {
      live = false
    }
  }, [routeKey, startAddress, index])

  const effective: ItineraryDay = googleTimes
    ? { ...day, stops: day.stops.map((s) => (googleTimes[s.id] !== undefined ? { ...s, travelMinutesBefore: googleTimes[s.id] } : s)) }
    : day
  const times = scheduleDay(effective)
  const lastStop = effective.stops[effective.stops.length - 1]
  const endTime = lastStop ? addMinutesToTime(times[times.length - 1] ?? effective.startTime, lastStop.durationMinutes) : effective.startTime
  const [sh, sm] = (effective.startTime || '09:00').split(':').map(Number)
  const [eh, em] = endTime.split(':').map(Number)
  const span = eh * 60 + em - (sh * 60 + sm)
  const driving = effective.stops.reduce((n, s) => n + (s.travelMinutesBefore ?? 0), 0)
  const long = span > 10 * 60

  const setStop = (id: string, patch: Partial<ItineraryStop>) => onChange({ ...day, stops: day.stops.map((s) => (s.id === id ? { ...s, ...patch } : s)) })
  const move = (i: number, dir: -1 | 1) => {
    const j = i + dir
    if (j < 1 || j > day.stops.length - 2) return
    const stops = [...day.stops]
    ;[stops[i], stops[j]] = [stops[j], stops[i]]
    onChange({ ...day, stops })
  }
  const insert = (stop: ItineraryStop) => {
    const at = Math.max(1, day.stops.length - 1)
    onChange({ ...day, stops: [...day.stops.slice(0, at), stop, ...day.stops.slice(at)] })
  }

  return (
    <article aria-labelledby={`day-title-${day.id}`} className="rounded-[1.5rem] bg-white p-5 shadow-card ring-1 ring-line sm:p-7">
      <header className="flex flex-wrap items-end gap-4">
        <h3 id={`day-title-${day.id}`} className="text-xl">
          <span className="text-sunset-600">Day {index + 1}</span>
          {date && <span className="ml-2 text-base font-bold text-ink-soft">{formatDateLong(date)}</span>}
        </h3>
        <div className="min-w-[12rem] flex-1">
          <label htmlFor={`day-name-${day.id}`} className="sr-only">
            Day {index + 1} title
          </label>
          <input
            id={`day-name-${day.id}`}
            className="field-input"
            placeholder="Give this day a name (optional)"
            value={day.title}
            onChange={(e) => onChange({ ...day, title: e.target.value })}
          />
        </div>
        <div>
          <label htmlFor={`day-start-${day.id}`} className="field-label">
            Pickup time
          </label>
          <input
            id={`day-start-${day.id}`}
            type="time"
            className="field-input w-36"
            value={day.startTime}
            onChange={(e) => onChange({ ...day, startTime: e.target.value })}
          />
        </div>
        {total > 1 && (
          <button
            type="button"
            onClick={onRemove}
            className="mb-1 inline-flex items-center gap-1.5 rounded-full px-3 py-2 text-sm font-bold text-danger hover:bg-[#fdecea]"
          >
            <Trash2 className="h-4 w-4" aria-hidden="true" /> Remove day
          </button>
        )}
      </header>

      <div className="mt-6 grid gap-8 xl:grid-cols-[1.25fr_1fr]">
        <ol className="space-y-2" aria-label={`Stops on day ${index + 1}`}>
          {effective.stops.map((s, i) => {
            const Icon = STOP_ICON[s.kind]
            const fixedEnds = s.kind === 'pickup' || s.kind === 'dropoff' || (s.kind === 'rest' && i === effective.stops.length - 1)
            return (
              <li key={s.id} className="rounded-xl bg-pavement p-3 sm:p-4">
                {i > 0 && s.travelMinutesBefore ? (
                  <p className="-mt-1 mb-2 text-xs font-bold text-ink-faint">
                    {googleTimes?.[s.id] !== undefined
                      ? `Drive about ${formatMinutes(s.travelMinutesBefore)} (Google Maps)`
                      : `Drive ≈ ${formatMinutes(s.travelMinutesBefore)} (rough estimate)`}
                  </p>
                ) : null}
                <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
                  <span className="w-[4.5rem] shrink-0 text-sm font-extrabold tabular-nums">{formatTime12(times[i])}</span>
                  <Icon className={cn('h-4 w-4 shrink-0', s.kind === 'destination' ? 'text-sunset-600' : 'text-sky-700')} aria-hidden="true" />
                  {s.kind === 'custom' || s.kind === 'meal' || s.kind === 'rest' || s.kind === 'pickup' ? (
                    <textarea
                      aria-label="Stop name"
                      rows={1}
                      className="field-sizing-content min-w-0 flex-1 resize-none rounded-md border border-transparent bg-transparent px-1 font-bold hover:border-line focus:border-sky-500 focus:bg-white"
                      value={s.name}
                      onKeyDown={(e) => e.key === 'Enter' && e.preventDefault()}
                      onChange={(e) => setStop(s.id, { name: e.target.value.replace(/\n/g, ' ') })}
                    />
                  ) : (
                    <span className="min-w-0 flex-1 font-bold">{s.name}</span>
                  )}
                  {!fixedEnds && (
                    <span className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => move(i, -1)}
                        disabled={i <= 1}
                        className="grid h-8 w-8 place-items-center rounded-full hover:bg-white disabled:opacity-30"
                        aria-label={`Move ${s.name} earlier`}
                      >
                        <ArrowUp className="h-4 w-4" aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        onClick={() => move(i, 1)}
                        disabled={i >= effective.stops.length - 2}
                        className="grid h-8 w-8 place-items-center rounded-full hover:bg-white disabled:opacity-30"
                        aria-label={`Move ${s.name} later`}
                      >
                        <ArrowDown className="h-4 w-4" aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onChange({ ...day, stops: day.stops.filter((x) => x.id !== s.id) })}
                        className="grid h-8 w-8 place-items-center rounded-full text-danger hover:bg-white"
                        aria-label={`Remove ${s.name}`}
                      >
                        <Trash2 className="h-4 w-4" aria-hidden="true" />
                      </button>
                    </span>
                  )}
                </div>
                {!fixedEnds && (
                  <div className="mt-2 flex flex-wrap items-center gap-3 pl-[5.25rem] text-sm">
                    <label className="flex items-center gap-1.5">
                      <span className="text-ink-soft">Stay</span>
                      <select
                        className="rounded-md border border-line bg-white px-2 py-1"
                        value={s.durationMinutes}
                        onChange={(e) => setStop(s.id, { durationMinutes: Number(e.target.value) })}
                      >
                        {[15, 30, 45, 60, 75, 90, 120, 150, 180, 240, 300, 360].map((m) => (
                          <option key={m} value={m}>
                            {formatMinutes(m)}
                          </option>
                        ))}
                      </select>
                    </label>
                    <label className="flex items-center gap-1.5">
                      <span className="text-ink-soft">Not before</span>
                      <input
                        type="time"
                        className="rounded-md border border-line bg-white px-2 py-1"
                        value={s.fixedTime}
                        onChange={(e) => setStop(s.id, { fixedTime: e.target.value })}
                      />
                    </label>
                    {total > 1 && (
                      <label className="flex items-center gap-1.5">
                        <span className="text-ink-soft">Move to</span>
                        <select
                          className="rounded-md border border-line bg-white px-2 py-1"
                          value={index}
                          onChange={(e) => onMoveStop(s.id, Number(e.target.value))}
                        >
                          {Array.from({ length: total }, (_, d) => (
                            <option key={d} value={d}>
                              Day {d + 1}
                            </option>
                          ))}
                        </select>
                      </label>
                    )}
                  </div>
                )}
              </li>
            )
          })}
        </ol>

        <div className="space-y-4">
          <TripMap points={mapPoints} title={`Map of day ${index + 1}`} />
          <dl className="grid grid-cols-3 gap-3 text-center">
            <div className="rounded-xl bg-pavement p-3">
              <dt className="text-xs font-bold text-ink-soft">Day length</dt>
              <dd className="text-lg font-black">{formatMinutes(Math.max(0, span))}</dd>
            </div>
            <div className="rounded-xl bg-pavement p-3">
              <dt className="text-xs font-bold text-ink-soft">Driving</dt>
              <dd className="text-lg font-black">
                {googleTimes ? '' : '≈ '}
                {formatMinutes(driving)}
              </dd>
            </div>
            <div className="rounded-xl bg-pavement p-3">
              <dt className="text-xs font-bold text-ink-soft">Back around</dt>
              <dd className="text-lg font-black">{formatTime12(endTime)}</dd>
            </div>
          </dl>
          {long && (
            <p className="rounded-xl bg-[#fff4e5] px-4 py-3 text-sm text-navy-900" role="status">
              This day is over 10 hours. Consider moving a stop to another day — your driver needs reasonable hours too.
            </p>
          )}
          {!googleTimes && (
            <p className="text-xs text-ink-faint">
              Drive times marked ≈ are rough estimates from distance. We confirm real driving times when we plan your trip with you.
            </p>
          )}
          <AddStop
            destinations={destinations}
            used={new Set(day.stops.map((s) => s.destinationSlug).filter(Boolean) as string[])}
            onAdd={insert}
            startName={serviceArea.startingPoint.name}
          />
        </div>
      </div>
    </article>
  )
}

function AddStop({ destinations, used, onAdd }: { destinations: Destination[]; used: Set<string>; onAdd: (s: ItineraryStop) => void; startName: string }) {
  const [slug, setSlug] = useState('')
  const id = useMemo(() => newId(), [])
  return (
    <div className="rounded-xl p-4 ring-1 ring-line">
      <p className="font-extrabold">Add to this day</p>
      <div className="mt-2 flex flex-wrap gap-2">
        <label htmlFor={`add-${id}`} className="sr-only">
          Destination
        </label>
        <select id={`add-${id}`} className="field-input h-11 min-w-0 flex-1 py-0" value={slug} onChange={(e) => setSlug(e.target.value)}>
          <option value="">Choose a destination…</option>
          {regionOrder.map((r) => (
            <optgroup key={r} label={regionLabels[r]}>
              {destinations
                .filter((d) => d.region === r)
                .map((d) => (
                  <option key={d.slug} value={d.slug} disabled={used.has(d.slug)}>
                    {d.name}
                  </option>
                ))}
            </optgroup>
          ))}
        </select>
        <Button
          size="sm"
          variant="secondary"
          className="h-11"
          disabled={!slug}
          onClick={() => {
            const d = destinations.find((x) => x.slug === slug)
            if (d) onAdd(destinationStop(d))
            setSlug('')
          }}
        >
          Add
        </Button>
      </div>
      <div className="mt-3 flex flex-wrap gap-2">
        <Button
          size="sm"
          variant="outline"
          icon={<Utensils className="h-4 w-4" aria-hidden="true" />}
          onClick={() => onAdd({ ...pickupStop('Meal break'), kind: 'meal', durationMinutes: 60 })}
        >
          Meal break
        </Button>
        <Button
          size="sm"
          variant="outline"
          icon={<Coffee className="h-4 w-4" aria-hidden="true" />}
          onClick={() => onAdd({ ...pickupStop('Rest stop'), kind: 'custom', durationMinutes: 15 })}
        >
          Rest stop
        </Button>
        <Button
          size="sm"
          variant="outline"
          icon={<Plus className="h-4 w-4" aria-hidden="true" />}
          onClick={() => onAdd({ ...pickupStop('Your own stop'), kind: 'custom', durationMinutes: 45 })}
        >
          Your own stop
        </Button>
      </div>
    </div>
  )
}
