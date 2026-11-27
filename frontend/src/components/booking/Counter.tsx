import { Minus, Plus } from 'lucide-react'

/** Number stepper with large touch targets; the value is also typeable. */
export function Counter({
  id,
  label,
  hint,
  value,
  min,
  max,
  onChange,
  error,
}: {
  id: string
  label: string
  hint?: string
  value: number
  min: number
  max: number
  onChange: (n: number) => void
  error?: string
}) {
  const clamp = (n: number) => Math.min(max, Math.max(min, n))
  return (
    <div>
      <div className="flex items-center justify-between gap-4 rounded-[var(--radius-card)] p-4 ring-1 ring-line">
        <div>
          <label htmlFor={id} className="block font-extrabold text-navy-900">
            {label}
          </label>
          {hint && <p className="text-sm text-ink-faint">{hint}</p>}
        </div>
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => onChange(clamp(value - 1))}
            disabled={value <= min}
            aria-label={`Fewer ${label.toLowerCase()}`}
            aria-controls={id}
            className="grid h-11 w-11 place-items-center rounded-full bg-pavement text-navy-900 hover:bg-sky-100 disabled:opacity-40"
          >
            <Minus className="h-4 w-4" aria-hidden="true" />
          </button>
          <input
            id={id}
            type="number"
            inputMode="numeric"
            min={min}
            max={max}
            value={value}
            onChange={(e) => onChange(clamp(Number.parseInt(e.target.value || '0', 10) || 0))}
            aria-invalid={error ? true : undefined}
            className="w-12 [appearance:textfield] bg-transparent text-center text-xl font-black text-navy-900 outline-none [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"
          />
          <button
            type="button"
            onClick={() => onChange(clamp(value + 1))}
            disabled={value >= max}
            aria-label={`More ${label.toLowerCase()}`}
            aria-controls={id}
            className="grid h-11 w-11 place-items-center rounded-full bg-pavement text-navy-900 hover:bg-sky-100 disabled:opacity-40"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      </div>
      {error && <p className="field-error">{error}</p>}
    </div>
  )
}
