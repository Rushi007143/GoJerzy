import type { ReactNode } from 'react'
import { getDestination } from '../../content/destinations'
import {
  formatDateLong,
  formatTime12,
  luggageSummary,
  passengerSummary,
  serviceLabel,
  tripTypeLabels,
  vehicleLabels,
  type BookingDraft,
} from '../../lib/booking'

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
  if (value === '' || value === null || value === undefined) return null
  return (
    <>
      <dt className="text-sm font-bold text-ink-faint sm:text-base sm:font-normal">{label}</dt>
      <dd className="-mt-1 font-semibold break-words text-navy-900 sm:mt-0">{value}</dd>
    </>
  )
}

export function BookingSummary({ b, onEdit }: { b: BookingDraft; onEdit?: (step: number) => void }) {
  const tour = b.tourSlug ? getDestination(b.tourSlug) : undefined
  return (
    <div className="divide-y divide-line">
      <Group title="Journey" onEdit={onEdit && (() => onEdit(1))}>
        <Row label="Service" value={serviceLabel(b.serviceType) + (tour ? ` — ${tour.name}` : '')} />
        <Row label="Trip" value={tripTypeLabels[b.tripType]} />
        <Row label="Pickup" value={b.pickupAddress} />
        <Row label="Destination" value={b.dropoffAddress} />
        <Row label="Pickup time" value={b.pickupDate && `${formatDateLong(b.pickupDate)}, ${formatTime12(b.pickupTime)}`} />
        {b.tripType === 'round_trip' && <Row label="Return" value={b.returnDate && `${formatDateLong(b.returnDate)}, ${formatTime12(b.returnTime)}`} />}
        <Row label="Flight" value={b.flightNumber} />
      </Group>
      <Group title="Passengers" onEdit={onEdit && (() => onEdit(2))}>
        <Row label="Travelers" value={passengerSummary(b)} />
        <Row label="Luggage" value={luggageSummary(b.luggage)} />
        <Row label="Vehicle" value={vehicleLabels[b.vehiclePreference]} />
      </Group>
      <Group title="Your details" onEdit={onEdit && (() => onEdit(3))}>
        <Row label="Name" value={b.fullName} />
        <Row label="Email" value={b.email} />
        <Row label="Phone" value={b.phone} />
        <Row label="Instructions" value={b.notes && <span className="whitespace-pre-line font-normal">{b.notes}</span>} />
      </Group>
    </div>
  )
}
