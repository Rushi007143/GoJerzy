import type { ReactNode } from 'react'
import { cn } from '../lib/cn'
import { statusLabels, type BookingStatus } from './adminApi'

const statusStyles: Record<BookingStatus, string> = {
  new: 'bg-sunset-500 text-navy-950',
  pending: 'bg-sky-200 text-navy-900',
  confirmed: 'bg-navy-900 text-white',
  completed: 'bg-emerald-100 text-emerald-900',
  cancelled: 'bg-zinc-200 text-zinc-700',
}

export function StatusBadge({ status }: { status: BookingStatus }) {
  return <span className={cn('inline-flex rounded-full px-2.5 py-0.5 text-xs font-extrabold', statusStyles[status])}>{statusLabels[status]}</span>
}

export function AdminCard({ title, action, children, className }: { title?: ReactNode; action?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <section className={cn('rounded-2xl bg-white p-5 ring-1 ring-line sm:p-6', className)}>
      {(title || action) && (
        <div className="mb-4 flex items-center justify-between gap-4">
          {title && <h2 className="text-lg">{title}</h2>}
          {action}
        </div>
      )}
      {children}
    </section>
  )
}

export function ErrorNote({ message }: { message: string }) {
  return (
    <p role="alert" className="rounded-xl bg-red-50 p-4 text-sm font-semibold text-danger">
      {message}
    </p>
  )
}

export function Loading({ label = 'Loading' }: { label?: string }) {
  return (
    <p role="status" className="py-10 text-center text-ink-faint">
      {label}…
    </p>
  )
}

export const fmtDateTime = (iso: string) =>
  new Intl.DateTimeFormat('en-US', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'America/New_York' }).format(new Date(iso))
