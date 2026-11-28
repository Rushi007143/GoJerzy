import { CalendarCheck, MessageCircle, Phone } from 'lucide-react'
import { Link, useLocation } from 'react-router-dom'
import { useSiteSettings } from '../../hooks/SiteSettings'
import { telHref } from '../../lib/phone'
import { whatsappLink } from '../../lib/whatsapp'

/**
 * Always-available contact: floating round buttons on larger screens and a
 * thumb-friendly action bar on phones. Hidden entirely if nothing is configured.
 */
export function FloatingContact() {
  const { contact } = useSiteSettings()
  const { pathname } = useLocation()
  const onBooking = ['/book', '/local-rides', '/plan-your-trip'].some((p) => pathname.startsWith(p))
  const wa = contact.whatsapp ? whatsappLink(contact.whatsapp, 'Hello gojerzy! I’d like to ask about a ride.') : ''

  return (
    <>
      {(contact.whatsapp || contact.phone) && (
        <div className="fixed bottom-6 right-6 z-30 hidden flex-col gap-3 md:flex">
          {wa && (
            <a
              href={wa}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Chat with gojerzy on WhatsApp"
              className="grid h-14 w-14 place-items-center rounded-full bg-whatsapp text-white shadow-lift transition-transform hover:-translate-y-0.5"
            >
              <MessageCircle className="h-6 w-6" aria-hidden="true" />
            </a>
          )}
          {contact.phone && (
            <a
              href={telHref(contact.phone)}
              aria-label="Call gojerzy"
              className="grid h-14 w-14 place-items-center rounded-full bg-navy-900 text-white shadow-lift transition-transform hover:-translate-y-0.5"
            >
              <Phone className="h-6 w-6" aria-hidden="true" />
            </a>
          )}
        </div>
      )}

      <div className="fixed inset-x-0 bottom-0 z-30 border-t border-line bg-white/95 px-3 pb-[max(0.5rem,env(safe-area-inset-bottom))] pt-2 backdrop-blur md:hidden">
        <div className="flex gap-2">
          {!onBooking && (
            <Link to="/book" className="flex h-12 flex-1 items-center justify-center gap-2 rounded-full bg-sunset-500 font-extrabold text-navy-950">
              <CalendarCheck className="h-5 w-5" aria-hidden="true" />
              Book
            </Link>
          )}
          {wa && (
            <a
              href={wa}
              target="_blank"
              rel="noopener noreferrer"
              className="flex h-12 flex-1 items-center justify-center gap-2 rounded-full bg-whatsapp font-extrabold text-white"
            >
              <MessageCircle className="h-5 w-5" aria-hidden="true" />
              WhatsApp
            </a>
          )}
          {contact.phone && (
            <a href={telHref(contact.phone)} className="flex h-12 flex-1 items-center justify-center gap-2 rounded-full bg-navy-900 font-extrabold text-white">
              <Phone className="h-5 w-5" aria-hidden="true" />
              Call
            </a>
          )}
        </div>
      </div>
    </>
  )
}
