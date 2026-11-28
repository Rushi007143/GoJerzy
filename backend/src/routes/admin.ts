import bcrypt from 'bcryptjs'
import express, { Router } from 'express'
import type { AppContext } from '../app.js'
import { requireAdmin, signToken } from '../middleware/auth.js'
import { parseQuery } from '../middleware/validate.js'
import { HttpError, notFound } from '../lib/errors.js'
import { toBooking, toExperience, toHistory, toMessage, toQuote, toTour, type BookingRow, type TourRow } from '../lib/mappers.js'
import {
  BOOKING_CATEGORIES,
  BOOKING_STATUSES,
  RESERVING_STATUSES,
  bookingListQuery,
  bookingUpdateSchema,
  experienceSchema,
  localDateTime,
  loginSchema,
  operationsSchema,
  passwordChangeSchema,
  pricingSchema,
  quoteSchema,
  quoteUpdateSchema,
  reservationsSchema,
  scheduleBlockSchema,
  scheduleQuery,
  settingsSchema,
  tourSchema,
  type BookingCategory,
  type BookingStatus,
} from '../lib/schemas.js'
import { addDays, nowInNewYork } from '../lib/time.js'
import {
  activateBooking,
  blockedRange,
  bookingWindows,
  createBlock,
  deactivateBooking,
  findConflicts,
  replaceBookingWindows,
  scheduleBetween,
} from '../services/availability.js'
import { quoteEmail, statusEmail } from '../services/email.js'
import { loadItinerary } from '../services/itinerary.js'
import { getOperations, getPricing, saveOperations, savePricing } from '../services/operations.js'
import { getSettings, saveSettings } from '../services/settings.js'
import { saveUpload } from '../services/uploads.js'

const PAGE_SIZE = 25
const expressRaw = express.raw({ type: ['image/jpeg', 'image/png', 'image/webp'], limit: '5mb' })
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
    const cats = await db.query<{ category: string; n: number }>(
      `SELECT category, count(*) AS n FROM bookings WHERE status IN ('new','pending') GROUP BY category`,
    )
    const openByCategory = Object.fromEntries(BOOKING_CATEGORIES.map((c) => [c, 0])) as Record<string, number>
    for (const c of cats.rows) openByCategory[c.category] = c.n
    res.json({ byStatus, openByCategory, newToday: newToday.rows[0].n, unreadMessages: unread.rows[0].n, upcoming: upcoming.rows.map(toBooking) })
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
    if (q.category) {
      params.push(q.category)
      where.push(`category = $${params.length}`)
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
      `SELECT h.id, h.event_type, h.from_status, h.to_status, h.note, h.created_at, a.email AS changed_by_email
       FROM booking_status_history h LEFT JOIN admin_users a ON a.id = h.changed_by
       WHERE h.booking_id = $1 ORDER BY h.created_at DESC, h.id DESC`,
      [id],
    )
    const [quotes, reservations, itinerary] = await Promise.all([
      db.query('SELECT * FROM booking_quotes WHERE booking_id = $1 ORDER BY created_at DESC, id DESC', [id]),
      bookingWindows(db, id),
      loadItinerary(db, id),
    ])
    return { booking: toBooking(b.rows[0]), history: h.rows.map(toHistory), quotes: quotes.rows.map(toQuote), reservations, itinerary }
  }

  const logEvent = (q: { query: typeof db.query }, bookingId: number, status: string, eventType: string, note: string, adminId: number) =>
    q.query('INSERT INTO booking_status_history (booking_id, from_status, to_status, note, changed_by, event_type) VALUES ($1,$2,$2,$3,$4,$5)', [
      bookingId,
      status,
      note,
      adminId,
      eventType,
    ])

  r.get('/bookings/:id', async (req, res) => {
    res.json(await loadBooking(idParam(req.params.id)))
  })

  r.patch('/bookings/:id', async (req, res) => {
    const id = idParam(req.params.id)
    const body = bookingUpdateSchema.parse(req.body ?? {})
    const client = await db.connect()
    let from: BookingStatus
    let to: BookingStatus
    try {
      await client.query('BEGIN')
      const cur = await client.query<{ status: BookingStatus }>('SELECT status FROM bookings WHERE id = $1 FOR UPDATE', [id])
      if (!cur.rows[0]) throw notFound('Booking')
      from = cur.rows[0].status
      to = body.status ?? from
      const wasReserving = RESERVING_STATUSES.includes(from)
      const willReserve = RESERVING_STATUSES.includes(to)
      // Accepting a request reserves the SUV — checked against every other reservation and block.
      if (willReserve && !wasReserving) await activateBooking(client, id)
      if (!willReserve && wasReserving) await deactivateBooking(client, id)
      if (to !== from) {
        await client.query('UPDATE bookings SET status = $1, status_reason = $2, updated_at = now() WHERE id = $3', [
          to,
          to === 'declined' || to === 'cancelled' ? body.reason || null : null,
          id,
        ])
      }
      if (body.adminNotes !== undefined) {
        await client.query('UPDATE bookings SET admin_notes = $1, updated_at = now() WHERE id = $2', [body.adminNotes || null, id])
      }
      if (to !== from || body.note) {
        await client.query('INSERT INTO booking_status_history (booking_id, from_status, to_status, note, changed_by) VALUES ($1,$2,$3,$4,$5)', [
          id,
          from,
          to,
          [body.note, to !== from && body.reason ? `Reason: ${body.reason}` : null].filter(Boolean).join(' — ') || null,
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
    const result = await loadBooking(id)
    let emailed = false
    if (body.notifyCustomer && to !== from && (to === 'confirmed' || to === 'declined' || to === 'cancelled') && result.booking.customerEmail) {
      try {
        await ctx.mailer.send(statusEmail({ ...result.booking, customerEmail: result.booking.customerEmail }, to, body.reason || null))
        await logEvent(db, id, to, 'message', `Status email sent to ${result.booking.customerEmail}`, req.admin!.id)
        emailed = true
      } catch (err) {
        ctx.logger.error('Status email failed:', err)
      }
    }
    res.json({ ...(emailed ? await loadBooking(id) : result), emailed })
  })

  // Adjust the SUV reservation windows for a booking (checked if the booking holds the SUV).
  r.put('/bookings/:id/reservations', async (req, res) => {
    const id = idParam(req.params.id)
    const { windows } = reservationsSchema.parse(req.body ?? {})
    const ops = await getOperations(db)
    const client = await db.connect()
    try {
      await client.query('BEGIN')
      const cur = await client.query<{ status: BookingStatus; category: BookingCategory; trip_days: number }>(
        'SELECT status, category, trip_days FROM bookings WHERE id = $1 FOR UPDATE',
        [id],
      )
      if (!cur.rows[0]) throw notFound('Booking')
      const b = cur.rows[0]
      await replaceBookingWindows(
        client,
        id,
        windows.map((w, i) => ({ label: w.label ?? (i === 0 ? 'Trip' : `Window ${i + 1}`), startsAt: w.startsAt, endsAt: w.endsAt })),
        ops,
        b.category,
        b.trip_days,
        RESERVING_STATUSES.includes(b.status),
      )
      await logEvent(
        client,
        id,
        b.status,
        'reservation',
        `Reservation times updated: ${windows.map((w) => `${w.startsAt.replace('T', ' ')}–${w.endsAt.slice(11)}`).join(', ')}`,
        req.admin!.id,
      )
      await client.query('COMMIT')
    } catch (err) {
      await client.query('ROLLBACK')
      throw err
    } finally {
      client.release()
    }
    res.json(await loadBooking(id))
  })

  // ── Quotes ──────────────────────────────────────────────
  r.post('/bookings/:id/quotes', async (req, res) => {
    const id = idParam(req.params.id)
    const q = quoteSchema.parse(req.body ?? {})
    const b = await db.query<{ status: string }>('SELECT status FROM bookings WHERE id = $1', [id])
    if (!b.rows[0]) throw notFound('Booking')
    await db.query(
      `INSERT INTO booking_quotes (booking_id, amount_cents, deposit_cents, inclusions, exclusions, notes, valid_until, created_by)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8)`,
      [id, q.amountCents, q.depositCents, q.inclusions, q.exclusions, q.notes, q.validUntil, req.admin!.id],
    )
    await logEvent(db, id, b.rows[0].status, 'quote', `Quote drafted: $${(q.amountCents / 100).toFixed(2)}`, req.admin!.id)
    res.status(201).json(await loadBooking(id))
  })

  r.patch('/quotes/:id', async (req, res) => {
    const quoteId = idParam(req.params.id)
    const body = quoteUpdateSchema.parse(req.body ?? {})
    const { rows } = await db.query(
      `UPDATE booking_quotes SET status = $1,
         sent_at = CASE WHEN $1 = 'sent' THEN COALESCE(sent_at, now()) ELSE sent_at END,
         responded_at = CASE WHEN $1 IN ('accepted','declined') THEN now() ELSE responded_at END
       WHERE id = $2 RETURNING *`,
      [body.status, quoteId],
    )
    if (!rows[0]) throw notFound('Quote')
    const quote = toQuote(rows[0])
    const detail = await loadBooking(quote.bookingId)
    let emailed = false
    if (body.status === 'sent' && body.sendEmail && detail.booking.customerEmail) {
      try {
        await ctx.mailer.send(quoteEmail({ ...detail.booking, customerEmail: detail.booking.customerEmail }, quote))
        emailed = true
      } catch (err) {
        ctx.logger.error('Quote email failed:', err)
      }
    }
    await logEvent(
      db,
      quote.bookingId,
      detail.booking.status,
      'quote',
      `Quote $${(quote.amountCents / 100).toFixed(2)} marked ${body.status}${emailed ? ` and emailed to ${detail.booking.customerEmail}` : ''}`,
      req.admin!.id,
    )
    res.json({ ...(await loadBooking(quote.bookingId)), emailed })
  })

  // ── Shared SUV schedule ─────────────────────────────────
  r.get('/schedule', async (req, res) => {
    const q = scheduleQuery.parse(req.query)
    if (addDays(q.from, 93) < q.to) throw new HttpError(400, 'Ask for at most three months at a time.')
    res.json({ entries: await scheduleBetween(db, q.from, q.to) })
  })

  r.get('/schedule/check', async (req, res) => {
    const startsAt = localDateTime.parse(req.query.startsAt)
    const endsAt = localDateTime.parse(req.query.endsAt)
    const exclude = req.query.excludeBookingId ? idParam(String(req.query.excludeBookingId)) : null
    const ops = await getOperations(db)
    const range = req.query.withBuffer === 'false' ? { from: startsAt, until: endsAt } : blockedRange({ startsAt, endsAt }, ops, false)
    res.json({ conflicts: await findConflicts(db, [range], exclude) })
  })

  r.post('/schedule/blocks', async (req, res) => {
    const block = scheduleBlockSchema.parse(req.body ?? {})
    const client = await db.connect()
    let id: number
    try {
      await client.query('BEGIN')
      id = await createBlock(client, block, req.admin!.id)
      await client.query('COMMIT')
    } catch (err) {
      await client.query('ROLLBACK')
      throw err
    } finally {
      client.release()
    }
    res.status(201).json({ id })
  })

  r.delete('/schedule/blocks/:id', async (req, res) => {
    const { rowCount } = await db.query(`DELETE FROM vehicle_schedule WHERE id = $1 AND kind <> 'booking'`, [idParam(req.params.id)])
    if (!rowCount) throw notFound('Block')
    res.json({ ok: true })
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
    t.categories,
    t.location,
    t.latitude,
    t.longitude,
    t.officialUrl,
    t.officialLabel,
    t.imageAlt,
    JSON.stringify(t.content ?? {}),
  ]
  const slugTaken = (what: string) => (err: unknown) => {
    if ((err as { code?: string }).code === '23505') throw new HttpError(409, `Another ${what} already uses that web address.`, { slug: 'Already in use.' })
    throw err
  }

  const createTour = async (body: unknown) => {
    const t = tourSchema.parse(body ?? {})
    const { rows } = await db
      .query<TourRow>(
        `INSERT INTO tours (slug, name, region, summary, duration, starting_price_cents, price_note, image_url, is_active, is_featured, sort_order,
           categories, location, latitude, longitude, official_url, official_label, image_alt, content)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18,$19) RETURNING *`,
        tourValues(t),
      )
      .catch(slugTaken('destination'))
    return toTour(rows[0])
  }
  const updateTour = async (id: number, body: unknown) => {
    const t = tourSchema.parse(body ?? {})
    const { rows } = await db
      .query<TourRow>(
        `UPDATE tours SET slug=$1, name=$2, region=$3, summary=$4, duration=$5, starting_price_cents=$6, price_note=$7, image_url=$8,
           is_active=$9, is_featured=$10, sort_order=$11, categories=$12, location=$13, latitude=$14, longitude=$15, official_url=$16,
           official_label=$17, image_alt=$18, content=$19, updated_at=now() WHERE id=$20 RETURNING *`,
        [...tourValues(t), id],
      )
      .catch(slugTaken('destination'))
    if (!rows[0]) throw notFound('Destination')
    return toTour(rows[0])
  }
  const deleteTour = async (id: number) => {
    const { rowCount } = await db.query('DELETE FROM tours WHERE id = $1', [id])
    if (!rowCount) throw notFound('Tour')
  }

  // /admin/tours is kept for compatibility; /admin/destinations is the same data.
  for (const base of ['/tours', '/destinations']) {
    r.get(base, async (_req, res) => {
      const { rows } = await db.query<TourRow>('SELECT * FROM tours ORDER BY sort_order, name')
      const list = rows.map(toTour)
      res.json(base === '/tours' ? { tours: list } : { destinations: list })
    })
    r.post(base, async (req, res) => {
      const t = await createTour(req.body)
      res.status(201).json(base === '/tours' ? { tour: t } : { destination: t })
    })
    r.put(`${base}/:id`, async (req, res) => {
      const t = await updateTour(idParam(req.params.id), req.body)
      res.json(base === '/tours' ? { tour: t } : { destination: t })
    })
    r.delete(`${base}/:id`, async (req, res) => {
      await deleteTour(idParam(req.params.id))
      res.json({ ok: true })
    })
  }

  // ── Experiences (ready-made packages) ───────────────────
  r.get('/experiences', async (_req, res) => {
    const { rows } = await db.query('SELECT * FROM experiences ORDER BY sort_order, name')
    res.json({ experiences: rows.map(toExperience) })
  })
  const experienceValues = (e: ReturnType<typeof experienceSchema.parse>) => [
    e.slug,
    e.name,
    e.isActive,
    e.isFeatured,
    e.sortOrder,
    e.startingPriceCents,
    JSON.stringify(e.data ?? {}),
  ]
  r.post('/experiences', async (req, res) => {
    const e = experienceSchema.parse(req.body ?? {})
    const { rows } = await db
      .query(
        `INSERT INTO experiences (slug, name, is_active, is_featured, sort_order, starting_price_cents, data) VALUES ($1,$2,$3,$4,$5,$6,$7) RETURNING *`,
        experienceValues(e),
      )
      .catch(slugTaken('experience'))
    res.status(201).json({ experience: toExperience(rows[0]) })
  })
  r.put('/experiences/:id', async (req, res) => {
    const e = experienceSchema.parse(req.body ?? {})
    const { rows } = await db
      .query(
        `UPDATE experiences SET slug=$1, name=$2, is_active=$3, is_featured=$4, sort_order=$5, starting_price_cents=$6, data=$7, updated_at=now()
         WHERE id=$8 RETURNING *`,
        [...experienceValues(e), idParam(req.params.id)],
      )
      .catch(slugTaken('experience'))
    if (!rows[0]) throw notFound('Experience')
    res.json({ experience: toExperience(rows[0]) })
  })
  r.delete('/experiences/:id', async (req, res) => {
    const { rowCount } = await db.query('DELETE FROM experiences WHERE id = $1', [idParam(req.params.id)])
    if (!rowCount) throw notFound('Experience')
    res.json({ ok: true })
  })

  // ── Vehicle, availability rules, service area, pricing ──
  r.get('/operations', async (_req, res) => {
    res.json(await getOperations(db))
  })
  r.put('/operations', async (req, res) => {
    res.json(await saveOperations(db, operationsSchema.parse(req.body ?? {}), req.admin!.id))
  })
  r.get('/pricing', async (_req, res) => {
    res.json(await getPricing(db))
  })
  r.put('/pricing', async (req, res) => {
    res.json(await savePricing(db, pricingSchema.parse(req.body ?? {}), req.admin!.id))
  })

  // ── Image uploads (destination, experience and vehicle photos) ──
  r.post('/uploads', expressRaw, async (req, res) => {
    const url = await saveUpload(config, req)
    res.status(201).json({ url })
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
