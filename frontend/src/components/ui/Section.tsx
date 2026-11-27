import type { ReactNode } from 'react'
import { cn } from '../../lib/cn'

export function Section({
  id,
  tone = 'white',
  className,
  children,
  labelledBy,
}: {
  id?: string
  tone?: 'white' | 'pavement' | 'navy'
  className?: string
  children: ReactNode
  labelledBy?: string
}) {
  return (
    <section
      id={id}
      aria-labelledby={labelledBy}
      className={cn('py-16 sm:py-24', tone === 'pavement' && 'bg-pavement', tone === 'navy' && 'bg-navy-900 text-white', className)}
    >
      <div className="container-page">{children}</div>
    </section>
  )
}

export function SectionHeading({
  id,
  title,
  intro,
  action,
  light = false,
  className,
}: {
  id?: string
  title: ReactNode
  intro?: ReactNode
  action?: ReactNode
  light?: boolean
  className?: string
}) {
  return (
    <div className={cn('mb-10 flex flex-col gap-5 sm:mb-12 md:flex-row md:items-end md:justify-between', className)}>
      <div className="max-w-2xl">
        <h2 id={id} className={cn('text-3xl sm:text-4xl', light && 'text-white')}>
          {title}
        </h2>
        {intro && <p className={cn('mt-4 text-lg', light ? 'text-sky-100/85' : 'text-ink-soft')}>{intro}</p>}
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </div>
  )
}
