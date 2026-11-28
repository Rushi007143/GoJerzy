import type { ReactNode } from 'react'
import { cn } from '../../lib/cn'

export function DateTimeField({
  id,
  label,
  type,
  value,
  onChange,
  error,
  min,
}: {
  id: string
  label: string
  type: 'date' | 'time'
  value: string
  onChange: (v: string) => void
  error?: string
  min?: string
}) {
  return (
    <div>
      <label htmlFor={id} className="field-label">
        {label}
      </label>
      <input
        id={id}
        type={type}
        min={min}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? `${id}-error` : undefined}
        className="field-input"
      />
      {error && (
        <p id={`${id}-error`} className="field-error">
          {error}
        </p>
      )}
    </div>
  )
}

export function TextField({
  id,
  label,
  value,
  onChange,
  error,
  hint,
  type = 'text',
  autoComplete,
  placeholder,
  optional,
}: {
  id: string
  label: string
  value: string
  onChange: (v: string) => void
  error?: string
  hint?: string
  type?: string
  autoComplete?: string
  placeholder?: string
  optional?: boolean
}) {
  const describedBy = error ? `${id}-error` : hint ? `${id}-hint` : undefined
  return (
    <div>
      <label htmlFor={id} className="field-label">
        {label}
        {optional && <span className="font-normal text-ink-faint"> (optional)</span>}
      </label>
      <input
        id={id}
        type={type}
        autoComplete={autoComplete}
        placeholder={placeholder}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy}
        className="field-input"
      />
      {error ? (
        <p id={`${id}-error`} className="field-error">
          {error}
        </p>
      ) : (
        hint && (
          <p id={`${id}-hint`} className="field-hint">
            {hint}
          </p>
        )
      )}
    </div>
  )
}

export function TextArea({
  id,
  label,
  value,
  onChange,
  error,
  hint,
  rows = 3,
  maxLength,
  placeholder,
}: {
  id: string
  label: string
  value: string
  onChange: (v: string) => void
  error?: string
  hint?: string
  rows?: number
  maxLength?: number
  placeholder?: string
}) {
  return (
    <div>
      <label htmlFor={id} className="field-label">
        {label} <span className="font-normal text-ink-faint">(optional)</span>
      </label>
      <textarea
        id={id}
        rows={rows}
        maxLength={maxLength}
        placeholder={placeholder}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? `${id}-error` : hint ? `${id}-hint` : undefined}
        className="field-input resize-y py-3"
      />
      {error ? (
        <p id={`${id}-error`} className="field-error">
          {error}
        </p>
      ) : (
        hint && (
          <p id={`${id}-hint`} className="field-hint">
            {hint}
          </p>
        )
      )}
    </div>
  )
}

/** Pill-shaped radio or checkbox choices. */
export function ChoiceChips<T extends string>({
  legend,
  name,
  options,
  value,
  onChange,
  multiple = false,
  error,
  hint,
  className,
}: {
  legend: ReactNode
  name: string
  options: { id: T; label: string }[]
  value: T[] | T | ''
  onChange: (v: T[] | T) => void
  multiple?: boolean
  error?: string
  hint?: string
  className?: string
}) {
  const selected = Array.isArray(value) ? value : value ? [value] : []
  const toggle = (id: T) => {
    if (!multiple) return onChange(id)
    onChange(selected.includes(id) ? selected.filter((v) => v !== id) : [...selected, id])
  }
  return (
    <fieldset className={className} aria-describedby={error ? `${name}-error` : hint ? `${name}-hint` : undefined}>
      <legend className="field-label">{legend}</legend>
      {hint && !error && (
        <p id={`${name}-hint`} className="field-hint -mt-1 mb-2">
          {hint}
        </p>
      )}
      <div className="flex flex-wrap gap-2">
        {options.map((o) => {
          const on = selected.includes(o.id)
          return (
            <label
              key={o.id}
              className={cn(
                'cursor-pointer rounded-full px-4 py-2 text-sm font-bold ring-2 transition-colors has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-sky-500',
                on ? 'bg-navy-900 text-white ring-navy-900' : 'bg-white text-navy-900 ring-line hover:ring-navy-600/40',
              )}
            >
              <input type={multiple ? 'checkbox' : 'radio'} name={name} value={o.id} checked={on} onChange={() => toggle(o.id)} className="sr-only" />
              {o.label}
            </label>
          )
        })}
      </div>
      {error && (
        <p id={`${name}-error`} className="field-error">
          {error}
        </p>
      )}
    </fieldset>
  )
}

/** Hidden spam trap: people never see or fill it; bots often do. */
export function Honeypot({ id, value, onChange }: { id: string; value: string; onChange: (v: string) => void }) {
  return (
    <div className="absolute -left-[9999px] h-px w-px overflow-hidden" aria-hidden="true">
      <label htmlFor={id}>Company</label>
      <input id={id} tabIndex={-1} autoComplete="off" value={value} onChange={(e) => onChange(e.target.value)} />
    </div>
  )
}
