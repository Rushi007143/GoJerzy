import bcrypt from 'bcryptjs'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { createApp } from '../src/app.js'
import { loadConfig } from '../src/config/env.js'
import { runMigrations } from '../src/db/migrate.js'
import { createPool, type Db } from '../src/db/pool.js'
import type { MailMessage, Mailer } from '../src/services/email.js'
import { addDays, nowInNewYork } from '../src/lib/time.js'

export const TEST_DB_URL = process.env.TEST_DATABASE_URL ?? 'postgres://gojerzy:gojerzy@localhost:5432/gojerzy_test'
export const ADMIN = { email: 'owner@gojerzy.test', password: 'correct horse battery staple' }

export const config = loadConfig({
  NODE_ENV: 'test',
  DATABASE_URL: TEST_DB_URL,
  JWT_SECRET: 'test-secret-that-is-definitely-longer-than-32-chars',
  CORS_ORIGINS: 'https://www.gojerzy.com,http://localhost:5173',
  SITE_URL: 'https://www.gojerzy.com',
  BUSINESS_NOTIFY_EMAIL: 'bookings@gojerzy.test',
  SEND_CUSTOMER_ACK: 'true',
  UPLOAD_DIR: path.join(tmpdir(), 'gojerzy-test-uploads'),
})

export const sent: MailMessage[] = []
export const mailer: Mailer = {
  enabled: true,
  async send(m) {
    sent.push(m)
  },
}
export const quietLogger = { log() {}, warn() {}, error() {} }

export async function setupDb(): Promise<Db> {
  const db = createPool(TEST_DB_URL)
  await db.query('DROP SCHEMA public CASCADE; CREATE SCHEMA public;')
  await runMigrations(db, () => {})
  await db.query('INSERT INTO admin_users (email, password_hash, name) VALUES ($1, $2, $3)', [ADMIN.email, await bcrypt.hash(ADMIN.password, 4), 'Owner'])
  return db
}

export async function resetData(db: Db) {
  await db.query('TRUNCATE bookings, booking_status_history, vehicle_schedule, booking_quotes, contact_messages, settings RESTART IDENTITY CASCADE')
  sent.length = 0
}

export const makeApp = (db: Db, rateLimit = false) => createApp({ db, config, mailer, rateLimit, logger: quietLogger })

export const futureDate = (days = 3) => addDays(nowInNewYork().date, days)

export const validBooking = () => ({
  serviceType: 'airport',
  tourSlug: null,
  tripType: 'one_way',
  pickupAddress: '30 Hudson St, Jersey City, NJ 07302',
  pickupPlaceId: 'ChIJ-example',
  dropoffAddress: 'Newark Liberty International Airport (EWR)',
  dropoffPlaceId: null,
  pickupDate: futureDate(),
  pickupTime: '06:30',
  returnDate: null,
  returnTime: null,
  flightNumber: 'ua 1234',
  adults: 2,
  children: 1,
  luggage: 3,
  vehiclePreference: 'suv',
  fullName: 'Maria Lopez',
  email: 'Maria@Example.com',
  phone: '(201) 555-0142',
  notes: 'Car seat for a 4 year old <please>',
  company: '',
})

export const flush = () => new Promise((r) => setTimeout(r, 20))
