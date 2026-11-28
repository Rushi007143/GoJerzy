import { Search } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { Button } from '../../components/ui/Button'
import { formatDateLong, formatTime12 } from '../../lib/booking'
import { bookingTypes, type BookingType } from '../../lib/booking'
import { BOOKING_CATEGORIES, BOOKING_STATUSES, categoryLabels, statusLabels, type AdminBooking } from '../adminApi'
import { useAuth } from '../auth'
import { ErrorNote, Loading, StatusBadge, fmtDateTime } from '../ui'

export default function BookingsPage() {
  const { api, handleError } = useAuth()
  const [params, setParams] = useSearchParams()
  const status = params.get('status') ?? ''
  const category = params.get('category') ?? ''
  const search = params.get('search') ?? ''
  const page = Number(params.get('page') ?? '1') || 1
  const [query, setQuery] = useState(search)
  const [data, setData] = useState<{ bookings: AdminBooking[]; total: number; pageSize: number } | null>(null)
  const [error, setError] = useState('')

  useEffect(() => {
    if (!api) return
    setData(null)
    api
      .bookings({ status: status || undefined, category: category || undefined, search: search || undefined, page })
      .then(setData)
      .catch((e) => setError(handleError(e)))
  }, [api, status, category, search, page, handleError])

  const setParam = (k: string, v: string) => {
    const next = new URLSearchParams(params)
    if (v) next.set(k, v)
    else next.delete(k)
    if (k !== 'page') next.delete('page')
    setParams(next)
  }

  const pages = data ? Math.max(1, Math.ceil(data.total / data.pageSize)) : 1

  return (
    <div className="space-y-6">
      <h1 className="text-3xl">Bookings</h1>
      <div className="flex flex-col gap-3 sm:flex-row">
        <label className="sr-only" htmlFor="filter-status">
          Status
        </label>
        <select id="filter-status" value={status} onChange={(e) => setParam('status', e.target.value)} className="field-input sm:w-48">
          <option value="">All statuses</option>
          {BOOKING_STATUSES.map((s) => (
            <option key={s} value={s}>
              {statusLabels[s]}
            </option>
          ))}
        </select>
        <label className="sr-only" htmlFor="filter-category">
          Type
        </label>
        <select id="filter-category" value={category} onChange={(e) => setParam('category', e.target.value)} className="field-input sm:w-56">
          <option value="">All types</option>
          {BOOKING_CATEGORIES.map((c) => (
            <option key={c} value={c}>
              {categoryLabels[c]}
            </option>
          ))}
        </select>
        <form
          role="search"
          className="flex flex-1 gap-2"
          onSubmit={(e) => {
            e.preventDefault()
            setParam('search', query.trim())
          }}
        >
          <label className="sr-only" htmlFor="filter-search">
            Search bookings
          </label>
          <input
            id="filter-search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Reference, name, email, phone or address"
            className="field-input"
          />
          <Button type="submit" variant="secondary" icon={<Search className="h-4 w-4" aria-hidden="true" />}>
            Search
          </Button>
        </form>
      </div>
      {error && <ErrorNote message={error} />}
      {!data && !error && <Loading />}
      {data && data.bookings.length === 0 && (
        <p className="rounded-2xl bg-white p-8 text-center text-ink-faint ring-1 ring-line">No bookings match these filters.</p>
      )}
      {data && data.bookings.length > 0 && (
        <div className="overflow-hidden rounded-2xl bg-white ring-1 ring-line">
          <table className="w-full text-left text-sm">
            <thead className="hidden bg-pavement text-ink-soft md:table-header-group">
              <tr>
                <th className="px-4 py-3 font-bold">Reference</th>
                <th className="px-4 py-3 font-bold">Pickup</th>
                <th className="px-4 py-3 font-bold">Customer</th>
                <th className="px-4 py-3 font-bold">Route</th>
                <th className="px-4 py-3 font-bold">Status</th>
                <th className="px-4 py-3 font-bold">Received</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {data.bookings.map((b) => (
                <tr key={b.id} className="block p-4 hover:bg-pavement md:table-row md:p-0">
                  <td className="block md:table-cell md:px-4 md:py-3">
                    <Link to={`/admin/bookings/${b.id}`} className="font-extrabold text-navy-900 underline underline-offset-4">
                      {b.reference}
                    </Link>
                    <span className="block text-xs text-ink-faint">
                      {bookingTypes[b.bookingType as BookingType]?.label ?? b.bookingType}
                      {b.tripDays > 1 ? ` · ${b.tripDays} days` : ''}
                    </span>
                  </td>
                  <td className="block md:table-cell md:px-4 md:py-3">
                    {formatDateLong(b.pickupDate)}
                    <span className="block text-ink-soft">{formatTime12(b.pickupTime)}</span>
                  </td>
                  <td className="block md:table-cell md:px-4 md:py-3">
                    {b.customerName}
                    <span className="block text-ink-soft">{b.customerPhone}</span>
                  </td>
                  <td className="block max-w-xs md:table-cell md:px-4 md:py-3">
                    <span className="line-clamp-1">{b.pickupAddress}</span>
                    <span className="line-clamp-1 text-ink-soft">
                      {b.destinations.length ? `${b.destinations.length} destination${b.destinations.length === 1 ? '' : 's'}` : `to ${b.dropoffAddress}`}
                    </span>
                  </td>
                  <td className="block py-1 md:table-cell md:px-4 md:py-3">
                    <StatusBadge status={b.status} />
                  </td>
                  <td className="block text-ink-faint md:table-cell md:px-4 md:py-3">{fmtDateTime(b.createdAt)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {data && pages > 1 && (
        <nav aria-label="Pagination" className="flex items-center justify-between">
          <Button variant="outline" size="sm" disabled={page <= 1} onClick={() => setParam('page', String(page - 1))}>
            Previous
          </Button>
          <span className="text-sm text-ink-soft">
            Page {page} of {pages} ({data.total} bookings)
          </span>
          <Button variant="outline" size="sm" disabled={page >= pages} onClick={() => setParam('page', String(page + 1))}>
            Next
          </Button>
        </nav>
      )}
    </div>
  )
}
