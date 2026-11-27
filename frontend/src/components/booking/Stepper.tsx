import { Check } from 'lucide-react'
import { cn } from '../../lib/cn'

export const bookingSteps = ['Journey', 'Passengers', 'Your details', 'Review', 'Send'] as const

/** Progress through the booking form, drawn as stops along a route. */
export function Stepper({ current, onJump, maxReached }: { current: number; maxReached: number; onJump: (step: number) => void }) {
  return (
    <nav aria-label="Booking progress">
      <ol className="flex items-start">
        {bookingSteps.map((label, i) => {
          const step = i + 1
          const done = step < current
          const isCurrent = step === current
          const reachable = step <= maxReached && !isCurrent
          return (
            <li key={label} className="relative flex flex-1 flex-col items-center text-center">
              {i > 0 && (
                <span
                  aria-hidden="true"
                  className={cn('absolute right-1/2 top-[1.05rem] w-full border-t-[2.5px] border-dotted', step <= current ? 'border-navy-900' : 'border-line')}
                />
              )}
              <button
                type="button"
                disabled={!reachable}
                onClick={() => onJump(step)}
                aria-current={isCurrent ? 'step' : undefined}
                aria-label={`Step ${step}: ${label}${done ? ' (completed)' : ''}`}
                className={cn(
                  'relative z-10 grid h-9 w-9 place-items-center rounded-full text-sm font-black transition-colors',
                  isCurrent && 'bg-sunset-500 text-navy-950 ring-4 ring-sunset-500/25',
                  done && 'bg-navy-900 text-white',
                  !isCurrent && !done && 'bg-white text-ink-faint ring-2 ring-line',
                  reachable && 'cursor-pointer hover:ring-4 hover:ring-sky-200',
                )}
              >
                {done ? <Check className="h-4 w-4" aria-hidden="true" /> : step}
              </button>
              <span className={cn('mt-2 hidden text-xs font-bold sm:block', isCurrent ? 'text-navy-900' : 'text-ink-faint')}>{label}</span>
            </li>
          )
        })}
      </ol>
      <p className="mt-3 text-center text-sm font-bold text-navy-900 sm:hidden">
        Step {current} of {bookingSteps.length}: {bookingSteps[current - 1]}
      </p>
    </nav>
  )
}
