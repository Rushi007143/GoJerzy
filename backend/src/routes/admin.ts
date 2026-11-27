import bcrypt from 'bcryptjs'
import { Router } from 'express'
import type { AppContext } from '../app.js'
import { requireAdmin, signToken } from '../middleware/auth.js'
import { parseQuery } from '../middleware/validate.js'
import { HttpError, notFound } from '../lib/errors.js'
import { toBooking, toHistory, toMessage, toTour, type BookingRow, type TourRow } from '../lib/mappers.js'
import { BOOKING_STATUSES, bookingListQuery, bookingUpdateSchema, loginSchema, passwordChangeSchema, settingsSchema, tourSchema } from '../lib/schemas.js'
import { addDays, nowInNewYork } from '../lib/time.js'
import { getSettings, saveSettings } from '../services/settings.js'

const PAGE_SIZE = 25
// Compared against when an email isn't found, so response time doesn't reveal which emails exist.
const DUMMY_HASH = bcrypt.hashSync('not-a-real-password', 10)

const idParam = (raw: string) => {
  const id = Number(raw)
  if (!Number.isInteger(id) || id <= 0) throw notFound()
  return id
}

export function adminRoutes(ctx: AppContext) {
  const { db, config, limits } = ctx
  const r = Router()

  // ── Auth ────────────────────────────────────────────────
  r.post('/auth/login', limits.login, async (req, res) => {
    const { email, password } = loginSchema.parse(req.body ?? {})
    const { rows } = await db.query<{ id: number; email: string; name: string | null; password_hash: string }>(
      'SELECT id, email, name, password_hash FROM admin_users WHERE lower(email) = $1',
      [email],
    )
    const user = rows[0]
    const ok = await bcrypt.compare(password, user?.password_hash ?? DUMMY_HASH)
    if (!user || !ok) throw new HttpError(401, 'Email or password is incorrect.')
    await db.query('UPDATE admin_users SET last_login_at = now() WHERE id = $1', [user.id])
    const admin = { id: user.id, email: user.email, name: user.name }
    res.json({ token: signToken(config, admin), user: admin })
  })

  r.use(limits.admin, requireAdmin(config, db))

  r.get('/auth/me', (req, res) => {
    res.json({ user: req.admin })
  })

  r.post('/auth/password', async (req, res) => {
    const { currentPassword, newPassword } = passwordChangeSchema.parse(req.body ?? {})
    const { rows } = await db.query<{ password_hash: string }>('SELECT password_hash FROM admin_users WHERE id = $1', [req.admin!.id])
    if (!rows[0] || !(await bcrypt.compare(currentPassword, rows[0].password_hash))) {
      throw new HttpError(400, 'Your current password is incorrect.', { currentPassword: 'Your current password is incorrect.' })
    }
    await db.query('UPDATE admin_users SET password_hash = $1 WHERE id = $2', [await bcrypt.hash(newPassword, 12), req.admin!.id])
    res.json({ ok: true })
  })

  // ── Dashboard ───────────────────────────────────────────
  r.get('/stats', async (_req, res) => {
    const today = nowInNewYork().date
    const [counts, newToday, unread, upcoming] = await Promise.all([
      db.query<{ status: string; n: number }>('SELECT status, count(*) AS n FROM bookings GROUP BY status'),
      db.query<{ n: number }>(`SELECT count(*) AS n FROM bookings WHERE (created_at AT TIME ZONE 'America/New_York')::date = $1`, [today]),
      db.query<{ n: number }>('SELECT count(*) AS n FROM contact_messages WHERE NOT is_read'),
      db.query<BookingRow>(
        `SELECT * FROM bookings WHERE pickup_date BETWEEN $1 AND $2 AND status IN ('new','pending','confirmed')
         ORDER BY pickup_date, pickup_time LIMIT 20`,
        [today, addDays(today, 7)],
      ),
    ])
    const byStatus = Object.fromEntries(BOOKING_STATUSES.map((s) => [s, 0])) as Record<string, number>
    for (const c of counts.rows) byStatus[c.status] = c.n
    res.json({ byStatus, newToday: newToday.rows[0].n, unreadMessages: unread.rows[0].n, upcoming: upcoming.rows.map(toBooking) })
  })

  // ── Bookings ────────────────────────────────────────────
  r.get('/bookings', async (req, res) => {
    const q = parseQuery(bookingListQuery, req.query)
    const where: string[] = []
    const params: unknown[] = []
    if (q.status) {
      params.push(q.status)
      where.push(`status = $${params.length}`)
    }
    if (q.search) {
      params.push(`%${q.search.replace(/[\\%_]/g, (m) => `\\${m}`)}%`)
      const p = `$${params.length}`
      where.push(
        `(reference ILIKE ${p} OR customer_name ILIKE ${p} OR customer_email ILIKE ${p} OR customer_phone ILIKE ${p} OR pickup_address ILIKE ${p} OR dropoff_address ILIKE ${p})`,
      )
    }
    const clause = where.length ? `WHERE ${where.join(' AND ')}` : ''
    const total = await db.query<{ n: number }>(`SELECT count(*) AS n FROM bookings ${clause}`, params)
    const { rows } = await db.query<BookingRow>(
      `SELECT * FROM bookings ${clause} ORDER BY created_at DESC, id DESC LIMIT ${PAGE_SIZE} OFFSET ${(q.page - 1) * PAGE_SIZE}`,
      params,
    )
    res.json({ bookings: rows.map(toBooking), total: total.rows[0].n, page: q.page, pageSize: PAGE_SIZE })
  })

  const loadBooking = async (id: number) => {
    const b = await db.query<BookingRow>('SELECT * FROM bookings WHERE id = $1', [id])
    if (!b.rows[0]) throw notFound('Booking')
    const h = await db.query(
      `SELECT h.id, h.from_status, h.to_status, h.note, h.created_at, a.email AS changed_by_email
       FROM booking_status_history h LEFT JOIN admin_users a ON a.id = h.changed_by
       WHERE h.booking_id = $1 ORDER BY h.created_at DESC, h.id DESC`,
      [id],
    )
    return { booking: toBooking(b.rows[0]), history: h.rows.map(toHistory) }
  }

  r.get('/bookings/:id', async (req, res) => {
    res.json(await loadBooking(idParam(req.params.id)))
  })

  r.patch('/bookings/:id', async (req, res) => {
    const id = idParam(req.params.id)
    const body = bookingUpdateSchema.parse(req.body ?? {})
    const client = await db.connect()
    try {
      await client.query('BEGIN')
      const cur = await client.query<{ status: string }>('SELECT status FROM bookings WHERE id = $1 FOR UPDATE', [id])
      if (!cur.rows[0]) throw notFound('Booking')
      const from = cur.rows[0].status
      const to = body.status ?? from
      if (body.status && body.status !== from) {
        await client.query('UPDATE bookings SET status = $1, updated_at = now() WHERE id = $2', [to, id])
      }
      if (body.adminNotes !== undefined) {
        await client.query('UPDATE bookings SET admin_notes = $1, updated_at = now() WHERE id = $2', [body.adminNotes || null, id])
      }
      if (to !== from || body.note) {
        await client.query('INSERT INTO booking_status_history (booking_id, from_status, to_status, note, changed_by) VALUES ($1,$2,$3,$4,$5)', [
          id,
          from,
          to,
          body.note || null,
          req.admin!.id,
        ])
      }
      await client.query('COMMIT')
    } catch (err) {
      await client.query('ROLLBACK')
      throw err
    } finally {
      client.release()
    }
    res.json(await loadBooking(id))
  })

  // ── Messages ────────────────────────────────────────────
  r.get('/messages', async (req, res) => {
    const unread = req.query.unread === 'true'
    const { rows } = await db.query(`SELECT * FROM contact_messages ${unread ? 'WHERE NOT is_read' : ''} ORDER BY created_at DESC LIMIT 200`)
    res.json({ messages: rows.map(toMessage) })
  })

  r.patch('/messages/:id', async (req, res) => {
    const id = idParam(req.params.id)
    if (typeof req.body?.isRead !== 'boolean') throw new HttpError(400, 'isRead must be true or false.')
    const { rows } = await db.query('UPDATE contact_messages SET is_read = $1 WHERE id = $2 RETURNING *', [req.body.isRead, id])
    if (!rows[0]) throw notFound('Message')
    res.json({ message: toMessage(rows[0]) })
  })

  // ── Tours ───────────────────────────────────────────────
  r.get('/tours', async (_req, res) => {
    const { rows } = await db.query<TourRow>('SELECT * FROM tours ORDER BY sort_order, name')
    res.json({ tours: rows.map(toTour) })
  })

  const tourValues = (t: ReturnType<typeof tourSchema.parse>) => [
    t.slug,
    t.name,
    t.region,
    t.summary,
    t.duration,
    t.startingPriceCents,
    t.priceNote,
    t.imageUrl,
    t.isActive,
    t.isFeatured,
    t.sortOrder,
  ]
  const slugTaken = (err: unknown) => {
    if ((err as { code?: string }).code === '23505') throw new HttpError(409, 'Another tour already uses that web address.', { slug: 'Already in use.' })
    throw err
  }

  r.post('/tours', async (req, res) => {
    const t = tourSchema.parse(req.body ?? {})
    const { rows } = await db
      .query<TourRow>(
        `INSERT INTO tours (slug, name, region, summary, duration, starting_price_cents, price_note, image_url, is_active, is_featured, sort_order)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11) RETURNING *`,
        tourValues(t),
      )
      .catch(slugTaken)
    res.status(201).json({ tour: toTour(rows[0]) })
  })

  r.put('/tours/:id', async (req, res) => {
    const id = idParam(req.params.id)
    const t = tourSchema.parse(req.body ?? {})
    const { rows } = await db
      .query<TourRow>(
        `UPDATE tours SET slug=$1, name=$2, region=$3, summary=$4, duration=$5, starting_price_cents=$6, price_note=$7, image_url=$8,
           is_active=$9, is_featured=$10, sort_order=$11, updated_at=now() WHERE id=$12 RETURNING *`,
        [...tourValues(t), id],
      )
      .catch(slugTaken)
    if (!rows[0]) throw notFound('Tour')
    res.json({ tour: toTour(rows[0]) })
  })

  r.delete('/tours/:id', async (req, res) => {
    const { rowCount } = await db.query('DELETE FROM tours WHERE id = $1', [idParam(req.params.id)])
    if (!rowCount) throw notFound('Tour')
    res.json({ ok: true })
  })

  // ── Settings ────────────────────────────────────────────
  r.get('/settings', async (_req, res) => {
    res.json(await getSettings(db))
  })

  r.put('/settings', async (req, res) => {
    const s = settingsSchema.parse(req.body ?? {})
    res.json(await saveSettings(db, s, req.admin!.id))
  })

  return r
}
