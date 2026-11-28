import type { ReactNode } from 'react'
import { useSiteSettings } from '../../hooks/SiteSettings'
import { interestLabel } from '../../content/interests'
import {
  airportDirectionLabels,
  airportNames,
  bookingTypes,
  durationSummary,
  formatDateLong,
  formatTime12,
  isRideType,
  luggageSummary,
  paceLabels,
  passengerSummary,
  scheduleDay,
  tripTypeLabels,
  type BookingDraft,
} from '../../lib/booking'
import { formatMinutes } from '../../lib/geo'

function Group({ title, onEdit, children }: { title: string; onEdit?: () => void; children: ReactNode }) {
  return (
    <div className="py-5 first:pt-0 last:pb-0">
      <div className="mb-3 flex items-center justify-between gap-4">
        <h3 className="text-lg">{title}</h3>
        {onEdit && (
          <button
            type="button"
            onClick={onEdit}
            className="rounded-full px-3 py-1 text-sm font-extrabold text-navy-900 underline decoration-sunset-500 decoration-2 underline-offset-4 hover:bg-pavement"
          >
            Edit<span className="sr-only"> {title.toLowerCase()}</span>
          </button>
        )}
      </div>
      <dl className="grid gap-x-6 gap-y-2 sm:grid-cols-[11rem_1fr]">{children}</dl>
    </div>
  )
}

function Row({ label, value }: { label: string; value: ReactNode }) {
  if (value === '' || value === null || value === undefined || value === false) return null
  return (
    <>
      <dt className="text-sm font-bold text-ink-faint sm:text-base sm:font-normal">{label}</dt>
      <dd className="-mt-1 font-semibold break-words text-navy-900 sm:mt-0">{value}</dd>
    </>
  )
}

export function BookingSummary({ b, onEdit, experienceName }: { b: BookingDraft; onEdit?: (step: number) => void; experienceName?: string }) {
  const { destinations } = useSiteSettings()
  const ride = isRideType(b.bookingType)
  const name = (slug: string) => destinations.find((d) => d.slug === slug)?.name ?? slug
  const dests = [...new Set([...(b.tourSlug ? [b.tourSlug] : []), ...b.destinations])].map(name)
  return (
    <div className="divide-y divide-line">
      <Group title={ride ? 'Ride' : 'Trip'} onEdit={onEdit && (() => onEdit(1))}>
        <Row label="Booking type" value={bookingTypes[b.bookingType].label} />
        <Row label="Experience" value={experienceName} />
        <Row label="Duration" value={durationSummary(b)} />
        {b.bookingType === 'airport_transfer' && (
          <>
            <Row label="Airport" value={b.airportCode && airportNames[b.airportCode]} />
            <Row label="Direction" value={b.airportDirection && airportDirectionLabels[b.airportDirection]} />
          </>
        )}
        <Row label={ride ? 'Pickup' : 'Starting from'} value={b.pickupAddress} />
        {ride && <Row label="Drop-off" value={b.dropoffAddress} />}
        <Row label="Extra stops" value={b.additionalStops.filter(Boolean).join(' · ')} />
        {!ride && <Row label="Destinations" value={dests.join(', ')} />}
        <Row label={ride ? 'Pickup time' : 'Start'} value={b.pickupDate && `${formatDateLong(b.pickupDate)}, ${formatTime12(b.pickupTime)}`} />
        {ride && b.bookingType !== 'airport_transfer' && b.tripType === 'round_trip' && (
          <>
            <Row label="Trip" value={tripTypeLabels.round_trip} />
            <Row label="Return" value={b.returnDate && `${formatDateLong(b.returnDate)}, ${formatTime12(b.returnTime)}`} />
          </>
        )}
        <Row label="Flight" value={b.flightNumber} />
        <Row label="Sightseeing" value={b.bookingType === 'airport_transfer' && b.sightseeingAfterPickup && 'Requested after pickup, if the schedule allows'} />
        <Row
          label="Route"
          value={
            b.routeDistanceMiles !== null &&
            `${b.routeDistanceMiles} mi${b.routeDurationMinutes ? ` · about ${formatMinutes(b.routeDurationMinutes)}` : ''} (Google Maps)`
          }
        />
      </Group>
      {b.bookingType === 'custom_itinerary' && b.itinerary?.length ? (
        <div className="py-5">
          <div className="mb-3 flex items-center justify-between gap-4">
            <h3 className="text-lg">Itinerary</h3>
          </div>
          <ol className="space-y-3">
            {b.itinerary.map((d, i) => {
              const times = scheduleDay(d)
              return (
                <li key={d.id}>
                  <p className="font-extrabold">
                    Day {i + 1}
                    {d.title ? ` — ${d.title}` : ''}
                  </p>
                  <p className="text-ink-soft">{d.stops.map((s, j) => `${formatTime12(times[j])} ${s.name}`).join(' → ')}</p>
                </li>
              )
            })}
          </ol>
        </div>
      ) : null}
      <Group title="Travelers" onEdit={onEdit && (() => onEdit(2))}>
        <Row label="Passengers" value={passengerSummary(b)} />
        <Row label="Luggage" value={luggageSummary(b.luggage)} />
        {!ride && (
          <>
            <Row label="Interests" value={b.interests.map(interestLabel).join(', ')} />
            <Row label="Pace" value={b.travelPace && paceLabels[b.travelPace]} />
            <Row label="Budget" value={b.budget} />
            <Row label="Accommodation" value={b.accommodation} />
          </>
        )}
      </Group>
      <Group title="Contact" onEdit={onEdit && (() => onEdit(3))}>
        <Row label="Name" value={b.fullName} />
        <Row label="Phone" value={b.phone} />
        <Row label="Email" value={b.email} />
        <Row label="Instructions" value={b.notes} />
      </Group>
    </div>
  )
}
