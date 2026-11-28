import { CircleCheck, MessageCircle } from 'lucide-react'
import { useSiteSettings } from '../../hooks/SiteSettings'
import type { BookingCreated } from '../../lib/api'
import { isRideType, type BookingDraft } from '../../lib/booking'
import { buildWhatsAppBookingMessage, whatsappLink } from '../../lib/whatsapp'
import { Button, ButtonAnchor, ButtonLink } from '../ui/Button'
import { BookingSummary } from './BookingSummary'

/** Shown after a request is saved. It says clearly that this is a request, not a confirmed reservation. */
export function RequestConfirmation({
  booking,
  result,
  headingRef,
  onReset,
  resetLabel,
  experienceName,
}: {
  booking: BookingDraft
  result: BookingCreated
  headingRef: React.RefObject<HTMLHeadingElement | null>
  onReset: () => void
  resetLabel: string
  experienceName?: string
}) {
  const { contact, destinations } = useSiteSettings()
  const ride = isRideType(booking.bookingType)
  const names = Object.fromEntries(destinations.map((d) => [d.slug, d.name]))
  const reachBy = [booking.phone, booking.email].filter(Boolean).join(' or ')
  return (
    <>
      <header className="bg-navy-900 pt-28 pb-24 text-white sm:pt-36">
        <div className="container-page">
          <CircleCheck className="h-12 w-12 text-sky-400" aria-hidden="true" />
          <h1 ref={headingRef} tabIndex={-1} className="mt-4 text-4xl text-white outline-none sm:text-5xl">
            Request received
          </h1>
          <p className="mt-3 max-w-2xl text-lg text-sky-100/90">
            Thanks, {booking.fullName.split(' ')[0]}. Your request is with us — it isn’t a confirmed booking until we confirm it with you.
          </p>
        </div>
      </header>
      <div className="container-page -mt-16 pb-20 sm:pb-28">
        <div className="mx-auto max-w-3xl rounded-[1.5rem] bg-white p-5 shadow-lift ring-1 ring-line sm:p-10" role="status">
          <div className="flex flex-col gap-4 rounded-[var(--radius-card)] bg-pavement p-5 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="text-sm font-bold text-ink-soft">Request reference</p>
              <p className="mt-1 text-3xl font-black tracking-wide text-navy-900">{result.reference}</p>
            </div>
            <p className="max-w-xs text-sm text-ink-soft">Keep this reference handy if you contact us about this request.</p>
          </div>

          <h2 className="mt-8 text-2xl">What happens next</h2>
          <ol className="mt-4 space-y-3 text-ink-soft">
            <li className="flex gap-3">
              <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-navy-900 text-sm font-black text-white">1</span>
              We check the SUV’s schedule for your {ride ? 'date and time' : 'dates'}.
            </li>
            <li className="flex gap-3">
              <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-navy-900 text-sm font-black text-white">2</span>
              {ride
                ? `We contact you at ${reachBy} with the fare and pickup details.`
                : `We contact you at ${reachBy} to fine-tune the plan and send a personalized quote with what’s included.`}
            </li>
            <li className="flex gap-3">
              <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-sunset-500 text-sm font-black text-navy-950">3</span>
              Your {ride ? 'ride' : 'trip'} is booked once we’ve confirmed it with you.
            </li>
          </ol>

          <div className="mt-8 flex flex-wrap gap-3">
            {contact.whatsapp && (
              <ButtonAnchor
                variant="whatsapp"
                href={whatsappLink(
                  contact.whatsapp,
                  buildWhatsAppBookingMessage(booking, { reference: result.reference, destinationNames: names, experienceName }),
                )}
                target="_blank"
                rel="noopener noreferrer"
                icon={<MessageCircle className="h-5 w-5" aria-hidden="true" />}
              >
                Follow up on WhatsApp
              </ButtonAnchor>
            )}
            <Button variant="outline" onClick={onReset}>
              {resetLabel}
            </Button>
            <ButtonLink to="/" variant="ghost">
              Back to homepage
            </ButtonLink>
          </div>

          <h2 className="mt-10 text-2xl">Your request</h2>
          <div className="mt-5">
            <BookingSummary b={booking} experienceName={experienceName} />
          </div>
        </div>
      </div>
    </>
  )
}
