import { ContactButtons } from '../layout/ContactLinks'
import { RouteBanner } from '../brand/RouteLine'
import { ButtonLink } from './Button'

export function CtaPanel({
  title = 'Ready when you are',
  text = 'Send your request in a couple of minutes — we’ll confirm availability, fare and pickup details.',
  bookTo = '/book',
  bookLabel = 'Book your ride',
}: {
  title?: string
  text?: string
  bookTo?: string
  bookLabel?: string
}) {
  return (
    <div className="relative overflow-hidden rounded-[1.5rem] bg-navy-900 px-6 py-10 text-white sm:px-10 sm:py-12">
      <RouteBanner className="pointer-events-none absolute bottom-6 right-6 hidden w-[28rem] text-sky-500/50 lg:block" />
      <div className="relative max-w-xl">
        <h2 className="text-3xl text-white">{title}</h2>
        <p className="mt-3 text-lg text-sky-100/85">{text}</p>
        <div className="mt-7 flex flex-wrap gap-3">
          <ButtonLink to={bookTo} size="lg">
            {bookLabel}
          </ButtonLink>
          <ContactButtons size="lg" callVariant="outline-light" className="contents" />
        </div>
      </div>
    </div>
  )
}
