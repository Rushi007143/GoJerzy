import { useEffect, useState } from 'react'
import { Button } from '../../components/ui/Button'
import type { Policies } from '../../config/policies'
import type { AdminSettings } from '../adminApi'
import { useAuth } from '../auth'
import { AdminCard, ErrorNote, Loading } from '../ui'

const policyFields: { key: keyof Policies; label: string; hint: string }[] = [
  { key: 'cancellation', label: 'Cancellation policy', hint: 'Shown in the FAQ. Leave blank until decided.' },
  { key: 'changes', label: 'Booking changes', hint: 'How customers change a booking.' },
  { key: 'flightDelays', label: 'Flight delays and waiting time', hint: 'For airport pickups.' },
  { key: 'payment', label: 'Payment methods', hint: 'e.g. “Cash, card and Zelle.”' },
  { key: 'luggage', label: 'Luggage guidance', hint: 'Bags per vehicle, oversized items.' },
  { key: 'childSeats', label: 'Child seats', hint: 'What you can provide for children.' },
]

export default function SettingsPage() {
  const { api, handleError } = useAuth()
  const [s, setS] = useState<AdminSettings | null>(null)
  const [error, setError] = useState('')
  const [saved, setSaved] = useState(false)
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    api
      ?.settings()
      .then(setS)
      .catch((e) => setError(handleError(e)))
  }, [api, handleError])

  if (!s) return error ? <ErrorNote message={error} /> : <Loading />

  const setContact = (k: keyof AdminSettings['contact'], v: string) => setS({ ...s, contact: { ...s.contact, [k]: v } })
  const setPolicy = (k: keyof Policies, v: string) => setS({ ...s, policies: { ...s.policies, [k]: v } })

  const save = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!api) return
    setBusy(true)
    setError('')
    setSaved(false)
    try {
      setS(await api.saveSettings(s))
      setSaved(true)
    } catch (err) {
      setError(handleError(err))
    } finally {
      setBusy(false)
    }
  }

  return (
    <form onSubmit={save} className="space-y-6">
      <div>
        <h1 className="text-3xl">Settings</h1>
        <p className="mt-1 max-w-2xl text-ink-soft">
          These override the values built into the website. Leave a field blank to use the website’s built-in value (or hide it, if none is set).
        </p>
      </div>
      <AdminCard title="Contact details">
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="field-label" htmlFor="s-phone">
              Phone
            </label>
            <input
              id="s-phone"
              type="tel"
              value={s.contact.phone}
              onChange={(e) => setContact('phone', e.target.value)}
              placeholder="+12015550123"
              className="field-input"
            />
          </div>
          <div>
            <label className="field-label" htmlFor="s-wa">
              WhatsApp number
            </label>
            <input
              id="s-wa"
              value={s.contact.whatsapp}
              onChange={(e) => setContact('whatsapp', e.target.value)}
              placeholder="12015550123"
              className="field-input"
              aria-describedby="s-wa-hint"
            />
            <p id="s-wa-hint" className="field-hint">
              Country code and number, digits only.
            </p>
          </div>
          <div>
            <label className="field-label" htmlFor="s-email">
              Public email
            </label>
            <input id="s-email" type="email" value={s.contact.email} onChange={(e) => setContact('email', e.target.value)} className="field-input" />
          </div>
          <div>
            <label className="field-label" htmlFor="s-hours">
              Business hours
            </label>
            <input
              id="s-hours"
              value={s.contact.hours}
              onChange={(e) => setContact('hours', e.target.value)}
              placeholder="e.g. Open 24 hours, 7 days a week"
              className="field-input"
            />
          </div>
        </div>
      </AdminCard>
      <AdminCard title="Policies">
        <div className="grid gap-5">
          {policyFields.map((p) => (
            <div key={p.key}>
              <label className="field-label" htmlFor={`p-${p.key}`}>
                {p.label}
              </label>
              <textarea
                id={`p-${p.key}`}
                rows={2}
                value={s.policies[p.key]}
                onChange={(e) => setPolicy(p.key, e.target.value)}
                aria-describedby={`p-${p.key}-hint`}
                className="field-input"
              />
              <p id={`p-${p.key}-hint`} className="field-hint">
                {p.hint}
              </p>
            </div>
          ))}
        </div>
      </AdminCard>
      {error && <ErrorNote message={error} />}
      {saved && (
        <p role="status" className="font-bold text-success">
          Settings saved. Visitors see the changes on their next page load.
        </p>
      )}
      <Button type="submit" size="lg" disabled={busy}>
        {busy ? 'Saving…' : 'Save settings'}
      </Button>
    </form>
  )
}
