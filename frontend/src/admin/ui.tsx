import { useState, type ReactNode } from 'react'
import { cn } from '../lib/cn'
import { statusLabels, type BookingStatus } from './adminApi'

const statusStyles: Record<BookingStatus, string> = {
  new: 'bg-sunset-500 text-navy-950',
  pending: 'bg-sky-200 text-navy-900',
  confirmed: 'bg-navy-900 text-white',
  completed: 'bg-emerald-100 text-emerald-900',
  declined: 'bg-red-100 text-red-900',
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

/** Photo field: upload a JPEG/PNG/WebP (stored by the API) or paste an https:// URL. */
export function ImageField({
  id,
  label,
  value,
  onChange,
  upload,
  hint,
}: {
  id: string
  label: string
  value: string
  onChange: (url: string) => void
  upload: (file: File) => Promise<string>
  hint?: string
}) {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  return (
    <div>
      <label className="field-label" htmlFor={id}>
        {label}
      </label>
      <div className="flex flex-wrap items-start gap-3">
        {value && <img src={value} alt="" className="h-16 w-24 rounded-lg object-cover ring-1 ring-line" />}
        <div className="min-w-[14rem] flex-1 space-y-2">
          <input
            id={id}
            type="url"
            value={value}
            onChange={(e) => onChange(e.target.value)}
            placeholder="https://… or upload a photo"
            className="field-input"
          />
          <div className="flex flex-wrap items-center gap-3">
            <label className="inline-flex cursor-pointer items-center rounded-full bg-navy-900 px-4 py-2 text-sm font-extrabold text-white hover:bg-navy-800 has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-sky-500">
              {busy ? 'Uploading…' : 'Upload photo'}
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                className="sr-only"
                disabled={busy}
                onChange={async (e) => {
                  const file = e.target.files?.[0]
                  e.target.value = ''
                  if (!file) return
                  setBusy(true)
                  setError('')
                  try {
                    onChange(await upload(file))
                  } catch (err) {
                    setError(err instanceof Error ? err.message : 'Upload failed.')
                  } finally {
                    setBusy(false)
                  }
                }}
              />
            </label>
            {value && (
              <button type="button" className="text-sm font-bold text-danger hover:underline" onClick={() => onChange('')}>
                Remove photo
              </button>
            )}
          </div>
          {hint && <p className="field-hint">{hint}</p>}
          {error && <p className="field-error">{error}</p>}
        </div>
      </div>
    </div>
  )
}

/** One item per line ↔ string[] */
export const linesToList = (v: string) =>
  v
    .split('\n')
    .map((x) => x.trim())
    .filter(Boolean)
export const listToLines = (v: string[] | undefined) => (v ?? []).join('\n')

/** Dollars text ↔ cents (null when blank). */
export const centsToDollars = (c: number | null) => (c === null ? '' : (c / 100).toString())
export const dollarsToCents = (v: string): number | null => {
  const t = v.trim()
  if (!t) return null
  const n = Number(t)
  return Number.isFinite(n) && n >= 0 ? Math.round(n * 100) : null
}
