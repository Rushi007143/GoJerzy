import { Footprints, Ticket, TrainFront } from 'lucide-react'
import { Link } from 'react-router-dom'
import type { ExperienceDay } from '../../content/experiences'
import { formatMinutes } from '../../lib/geo'

/** A day of an experience as a route strip: stops in order, with walking / ticket / transit notes. */
export function DayTimeline({ day, index, total }: { day: ExperienceDay; index: number; total: number }) {
  return (
    <section aria-labelledby={`day-${index}`} className="rounded-[var(--radius-card)] bg-white p-5 ring-1 ring-line sm:p-7">
      <h3 id={`day-${index}`} className="flex flex-wrap items-baseline gap-x-3 text-xl">
        {total > 1 && <span className="text-base font-extrabold text-sunset-600">Day {index + 1}</span>}
        {day.title}
      </h3>
      {day.summary && <p className="mt-1 text-ink-soft">{day.summary}</p>}
      <ol className="mt-5 space-y-0">
        {day.stops.map((s, i) => (
          <li key={`${s.name}-${i}`} className="relative grid grid-cols-[1.5rem_1fr] gap-x-3 pb-5 last:pb-0">
            <span aria-hidden="true" className="relative flex justify-center">
              <span
                className={`z-10 mt-1.5 h-3.5 w-3.5 rounded-full border-[3px] ${s.optional ? 'border-ink-faint bg-white' : 'border-navy-900 bg-sunset-500'}`}
              />
              {i < day.stops.length - 1 && <span className="absolute top-5 bottom-[-0.25rem] w-0 border-l-2 border-dashed border-navy-900/25" />}
            </span>
            <div>
              <p className="font-bold">
                {s.destinationSlug ? (
                  <Link to={`/tours/${s.destinationSlug}`} className="hover:underline hover:underline-offset-4">
                    {s.name}
                  </Link>
                ) : (
                  s.name
                )}
                {s.optional && <span className="ml-2 text-sm font-semibold text-ink-faint">optional</span>}
              </p>
              <div className="mt-0.5 flex flex-wrap gap-x-4 gap-y-1 text-sm text-ink-soft">
                {s.durationMinutes ? <span>Suggested time: {formatMinutes(s.durationMinutes)}</span> : null}
                {s.walking && (
                  <span className="inline-flex items-center gap-1">
                    <Footprints className="h-3.5 w-3.5" aria-hidden="true" /> On foot from the drop-off
                  </span>
                )}
                {s.ticketed && (
                  <span className="inline-flex items-center gap-1">
                    <Ticket className="h-3.5 w-3.5" aria-hidden="true" /> Separate ticket
                  </span>
                )}
                {s.transit && (
                  <span className="inline-flex items-center gap-1">
                    <TrainFront className="h-3.5 w-3.5" aria-hidden="true" /> Ferry or transit
                  </span>
                )}
              </div>
              {s.note && <p className="mt-1 text-sm text-ink-soft">{s.note}</p>}
            </div>
          </li>
        ))}
      </ol>
    </section>
  )
}
