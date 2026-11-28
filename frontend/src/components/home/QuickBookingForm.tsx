import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { nowInNewYork } from '../../lib/booking'
import { AddressInput } from '../booking/AddressInput'
import { EndPin, RouteConnector, StartDot } from '../brand/RouteLine'
import { Button } from '../ui/Button'

/** Quick local-ride card: pickup → drop-off, date and time, then on to the local ride request form. */
export function QuickBookingForm() {
  const navigate = useNavigate()
  const [pickup, setPickup] = useState({ address: '', placeId: '' })
  const [dropoff, setDropoff] = useState({ address: '', placeId: '' })
  const [date, setDate] = useState('')
  const [time, setTime] = useState('')
  const today = nowInNewYork().date

  const submit = (e: React.FormEvent) => {
    e.preventDefault()
    const params = new URLSearchParams()
    if (pickup.address) params.set('pickup', pickup.address)
    if (pickup.placeId) params.set('pickupPlace', pickup.placeId)
    if (dropoff.address) params.set('dropoff', dropoff.address)
    if (dropoff.placeId) params.set('dropoffPlace', dropoff.placeId)
    if (date) params.set('date', date)
    if (time) params.set('time', time)
    navigate(`/local-rides${params.size ? `?${params.toString()}` : ''}#request`)
  }

  return (
    <form onSubmit={submit} aria-labelledby="quick-book-title" className="rounded-[1.5rem] bg-white p-5 text-ink shadow-lift sm:p-7">
      <h3 id="quick-book-title" className="text-xl">
        Where are you headed?
      </h3>
      <p className="mt-1 text-sm text-ink-soft">Start here — you’ll add passengers and contact details next.</p>

      <div className="mt-5 grid grid-cols-[1.25rem_1fr] gap-x-3">
        <div className="flex flex-col items-center pt-[2.7rem]">
          <StartDot />
          <RouteConnector animate className="h-[5.1rem]" />
          <EndPin animate />
        </div>
        <div className="space-y-4">
          <AddressInput
            id="quick-pickup"
            label="Pickup"
            placeholder="Address, hotel or airport"
            value={pickup.address}
            onChange={(address, placeId) => setPickup({ address, placeId })}
          />
          <AddressInput
            id="quick-dropoff"
            label="Drop-off"
            placeholder="Where to?"
            value={dropoff.address}
            onChange={(address, placeId) => setDropoff({ address, placeId })}
          />
        </div>
      </div>

      <div className="mt-4 grid grid-cols-2 gap-3">
        <div>
          <label htmlFor="quick-date" className="field-label">
            Date
          </label>
          <input id="quick-date" type="date" min={today} value={date} onChange={(e) => setDate(e.target.value)} className="field-input px-3" />
        </div>
        <div>
          <label htmlFor="quick-time" className="field-label">
            Time
          </label>
          <input id="quick-time" type="time" value={time} onChange={(e) => setTime(e.target.value)} className="field-input px-3" />
        </div>
      </div>

      <Button type="submit" size="lg" className="mt-5 w-full">
        Book a Quick Ride
      </Button>
    </form>
  )
}
