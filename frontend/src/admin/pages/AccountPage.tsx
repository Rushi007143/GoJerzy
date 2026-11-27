import { useState } from 'react'
import { Button } from '../../components/ui/Button'
import { useAuth } from '../auth'
import { AdminCard, ErrorNote } from '../ui'

export default function AccountPage() {
  const { api, user, handleError } = useAuth()
  const [current, setCurrent] = useState('')
  const [next, setNext] = useState('')
  const [confirm, setConfirm] = useState('')
  const [error, setError] = useState('')
  const [done, setDone] = useState(false)
  const [busy, setBusy] = useState(false)

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    setDone(false)
    if (next.length < 12) return setError('Use at least 12 characters for the new password.')
    if (next !== confirm) return setError('The new passwords don’t match.')
    setBusy(true)
    try {
      await api!.changePassword(current, next)
      setDone(true)
      setCurrent('')
      setNext('')
      setConfirm('')
    } catch (err) {
      setError(handleError(err))
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="max-w-xl space-y-6">
      <h1 className="text-3xl">Account</h1>
      <p className="text-ink-soft">Signed in as {user?.email}</p>
      <AdminCard title="Change password">
        <form onSubmit={submit} className="space-y-4">
          <div>
            <label className="field-label" htmlFor="pw-current">
              Current password
            </label>
            <input
              id="pw-current"
              type="password"
              autoComplete="current-password"
              required
              value={current}
              onChange={(e) => setCurrent(e.target.value)}
              className="field-input"
            />
          </div>
          <div>
            <label className="field-label" htmlFor="pw-new">
              New password
            </label>
            <input
              id="pw-new"
              type="password"
              autoComplete="new-password"
              required
              minLength={12}
              value={next}
              onChange={(e) => setNext(e.target.value)}
              className="field-input"
            />
          </div>
          <div>
            <label className="field-label" htmlFor="pw-confirm">
              Confirm new password
            </label>
            <input
              id="pw-confirm"
              type="password"
              autoComplete="new-password"
              required
              value={confirm}
              onChange={(e) => setConfirm(e.target.value)}
              className="field-input"
            />
          </div>
          {error && <ErrorNote message={error} />}
          {done && (
            <p role="status" className="font-bold text-success">
              Password updated.
            </p>
          )}
          <Button type="submit" disabled={busy}>
            {busy ? 'Updating…' : 'Update password'}
          </Button>
        </form>
      </AdminCard>
    </div>
  )
}
