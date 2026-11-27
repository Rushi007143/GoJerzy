import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { formatDateLong, formatTime12 } from '../../lib/booking'
import { BOOKING_STATUSES, statusLabels, type Stats } from '../adminApi'
import { useAuth } from '../auth'
import { AdminCard, ErrorNote, Loading, StatusBadge } from '../ui'

export default function DashboardPage() {
  const { api, handleError, user } = useAuth()
  const [stats, setStats] = useState<Stats | null>(null)
  const [error, setError] = useState('')

  useEffect(() => {
    api
      ?.stats()
      .then(setStats)
      .catch((e) => setError(handleError(e)))
  }, [api, handleError])

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl">Dashboard</h1>
        <p className="mt-1 text-ink-soft">Signed in as {user?.name || user?.email}</p>
      </div>
      {error && <ErrorNote message={error} />}
      {!stats && !error && <Loading />}
      {stats && (
        <>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
            {BOOKING_STATUSES.map((s) => (
              <Link key={s} to={`/admin/bookings?status=${s}`} className="rounded-2xl bg-white p-4 ring-1 ring-line hover:ring-navy-600/40">
                <p className="text-sm font-bold text-ink-soft">{statusLabels[s]}</p>
                <p className="mt-1 text-3xl font-black text-navy-900">{stats.byStatus[s] ?? 0}</p>
              </Link>
            ))}
            <Link to="/admin/messages" className="rounded-2xl bg-white p-4 ring-1 ring-line hover:ring-navy-600/40">
              <p className="text-sm font-bold text-ink-soft">Unread messages</p>
              <p className="mt-1 text-3xl font-black text-navy-900">{stats.unreadMessages}</p>
            </Link>
          </div>
          <AdminCard
            title="Upcoming rides (next 7 days)"
            action={
              <Link to="/admin/bookings" className="text-sm font-bold text-navy-900 underline underline-offset-4">
                All bookings
              </Link>
            }
          >
            {stats.upcoming.length === 0 ? (
              <p className="text-ink-faint">No new, pending or confirmed rides in the next 7 days.</p>
            ) : (
              <ul className="divide-y divide-line">
                {stats.upcoming.map((b) => (
                  <li key={b.id}>
                    <Link to={`/admin/bookings/${b.id}`} className="flex flex-wrap items-center justify-between gap-3 py-3 hover:bg-pavement">
                      <span>
                        <span className="font-extrabold text-navy-900">
                          {formatDateLong(b.pickupDate)}, {formatTime12(b.pickupTime)}
                        </span>
                        <span className="block text-sm text-ink-soft">
                          {b.customerName} — {b.pickupAddress} to {b.dropoffAddress}
                        </span>
                      </span>
                      <StatusBadge status={b.status} />
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </AdminCard>
        </>
      )}
    </div>
  )
}
