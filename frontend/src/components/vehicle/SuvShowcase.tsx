import { Armchair, Baby, Briefcase, Check, UserRound } from 'lucide-react'
import { useSiteSettings } from '../../hooks/SiteSettings'
import { VehicleArt } from '../brand/VehicleArt'
import { SmartImage } from '../ui/SmartImage'

/**
 * The one SUV. Capacity, luggage, amenities and child seats appear only once
 * the owner has entered them in the admin; until then we say they're confirmed
 * when you book.
 */
export function SuvShowcase({ headingId = 'suv-title' }: { headingId?: string }) {
  const { vehicle } = useSiteSettings()
  const facts = [
    { icon: Armchair, label: 'Seats', value: vehicle.seats ? `Up to ${vehicle.seats} passengers` : 'Confirmed when you book' },
    { icon: Briefcase, label: 'Luggage', value: vehicle.bags ? `Room for up to ${vehicle.bags} bags` : 'Tell us your bags — we confirm space' },
    { icon: Baby, label: 'Child seats', value: vehicle.childSeats || 'Ask when you book' },
    { icon: UserRound, label: 'Driver', value: 'Your dedicated driver-host for the whole reservation' },
  ]
  return (
    <div className="grid items-center gap-10 lg:grid-cols-[1.1fr_1fr]">
      <div className="relative">
        {vehicle.photoUrl ? (
          <SmartImage
            photo={{ src: vehicle.photoUrl, alt: vehicle.photoAlt || `The gojerzy ${vehicle.name}` }}
            aspect={16 / 10}
            sizes="(min-width: 1024px) 55vw, 100vw"
            className="aspect-[16/10] rounded-[var(--radius-media)]"
          />
        ) : (
          <div className="flex aspect-[16/10] items-end justify-center rounded-[var(--radius-media)] bg-gradient-to-b from-sky-100 to-sky-50 px-8 pb-10">
            <VehicleArt className="w-full max-w-md" />
          </div>
        )}
      </div>
      <div>
        <h2 id={headingId} className="text-3xl sm:text-4xl">
          Your private SUV. Your personal journey.
        </h2>
        <p className="mt-4 text-lg text-ink-soft">
          {vehicle.description ||
            'gojerzy is one SUV and one dedicated driver-host. When you book, the vehicle and driver are reserved for your trip only — no shared rides, no switching cars.'}
        </p>
        <dl className="mt-6 grid gap-4 sm:grid-cols-2">
          {facts.map(({ icon: Icon, label, value }) => (
            <div key={label} className="flex gap-3">
              <Icon className="mt-0.5 h-5 w-5 shrink-0 text-sky-700" aria-hidden="true" />
              <div>
                <dt className="text-sm text-ink-soft">{label}</dt>
                <dd className="font-bold">{value}</dd>
              </div>
            </div>
          ))}
        </dl>
        {vehicle.amenities.length > 0 && (
          <ul className="mt-6 flex flex-wrap gap-2" aria-label="Amenities">
            {vehicle.amenities.map((a) => (
              <li key={a} className="inline-flex items-center gap-1.5 rounded-full bg-sky-50 px-3 py-1 text-sm font-bold text-navy-900">
                <Check className="h-3.5 w-3.5 text-success" aria-hidden="true" />
                {a}
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  )
}
