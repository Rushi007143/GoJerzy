import { useEffect, useId, useMemo, useRef, useState, type ReactNode } from 'react'
import { PlacesSession, placesEnabled, type AddressSuggestion } from '../../lib/googlePlaces'
import { cn } from '../../lib/cn'

interface Props {
  id: string
  label: string
  value: string
  onChange: (value: string, placeId: string) => void
  placeholder?: string
  error?: string
  hint?: string
  leading?: ReactNode
  inputClassName?: string
  labelClassName?: string
  required?: boolean
}

/**
 * Address field with Google Places suggestions (ARIA combobox pattern).
 * Without a Maps key it is a normal text field, so booking still works.
 */
export function AddressInput({ id, label, value, onChange, placeholder, error, hint, leading, inputClassName, labelClassName, required }: Props) {
  const listId = useId()
  const session = useMemo(() => new PlacesSession(), [])
  const [suggestions, setSuggestions] = useState<AddressSuggestion[]>([])
  const [open, setOpen] = useState(false)
  const [active, setActive] = useState(-1)
  const [unavailable, setUnavailable] = useState(false)
  const typed = useRef(false)
  const timer = useRef<number | undefined>(undefined)

  useEffect(() => {
    if (!placesEnabled || unavailable || !typed.current) return
    window.clearTimeout(timer.current)
    const q = value.trim()
    if (q.length < 3) {
      setSuggestions([])
      setOpen(false)
      return
    }
    let cancelled = false
    timer.current = window.setTimeout(() => {
      session
        .suggest(q)
        .then((res) => {
          if (cancelled) return
          setSuggestions(res)
          setOpen(res.length > 0)
          setActive(-1)
        })
        .catch(() => {
          if (!cancelled) setUnavailable(true)
        })
    }, 250)
    return () => {
      cancelled = true
      window.clearTimeout(timer.current)
    }
  }, [value, session, unavailable])

  const choose = (s: AddressSuggestion) => {
    typed.current = false
    onChange(s.full, s.placeId)
    setOpen(false)
    setSuggestions([])
    session.end()
  }

  const onKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (!open || suggestions.length === 0) return
    if (e.key === 'ArrowDown') {
      e.preventDefault()
      setActive((i) => (i + 1) % suggestions.length)
    } else if (e.key === 'ArrowUp') {
      e.preventDefault()
      setActive((i) => (i <= 0 ? suggestions.length - 1 : i - 1))
    } else if (e.key === 'Enter' && active >= 0) {
      e.preventDefault()
      choose(suggestions[active])
    } else if (e.key === 'Escape') {
      setOpen(false)
    }
  }

  const describedBy = [error ? `${id}-error` : '', hint ? `${id}-hint` : ''].filter(Boolean).join(' ') || undefined

  return (
    <div className="relative">
      <label htmlFor={id} className={cn('field-label', labelClassName)}>
        {label}
      </label>
      <div className="relative">
        {leading && <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2">{leading}</span>}
        <input
          id={id}
          type="text"
          role={placesEnabled ? 'combobox' : undefined}
          aria-autocomplete={placesEnabled ? 'list' : undefined}
          aria-expanded={placesEnabled ? open : undefined}
          aria-controls={placesEnabled ? listId : undefined}
          aria-activedescendant={open && active >= 0 ? `${listId}-${active}` : undefined}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy}
          aria-required={required}
          autoComplete="street-address"
          placeholder={placeholder}
          value={value}
          onChange={(e) => {
            typed.current = true
            onChange(e.target.value, '')
          }}
          onKeyDown={onKeyDown}
          onBlur={() => window.setTimeout(() => setOpen(false), 120)}
          onFocus={() => suggestions.length > 0 && setOpen(true)}
          className={cn('field-input', leading ? 'pl-11' : undefined, inputClassName)}
        />
      </div>
      {open && (
        <ul
          id={listId}
          role="listbox"
          className="absolute inset-x-0 top-full z-30 mt-1.5 overflow-hidden rounded-xl border border-line bg-white py-1 text-ink shadow-lift"
        >
          {suggestions.map((s, i) => (
            <li
              key={s.placeId}
              id={`${listId}-${i}`}
              role="option"
              aria-selected={i === active}
              onMouseDown={(e) => {
                e.preventDefault()
                choose(s)
              }}
              onMouseEnter={() => setActive(i)}
              className={cn('cursor-pointer px-4 py-2.5', i === active && 'bg-sky-100')}
            >
              <span className="block font-bold text-navy-900">{s.primary}</span>
              {s.secondary && <span className="block text-sm text-ink-soft">{s.secondary}</span>}
            </li>
          ))}
          <li role="presentation" className="px-4 pb-1 pt-2 text-right text-[0.7rem] text-ink-faint">
            Suggestions by Google
          </li>
        </ul>
      )}
      {hint && !error && (
        <p id={`${id}-hint`} className="field-hint">
          {hint}
        </p>
      )}
      {error && (
        <p id={`${id}-error`} className="field-error">
          {error}
        </p>
      )}
    </div>
  )
}
