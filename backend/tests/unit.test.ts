import { describe, expect, it } from 'vitest'
import { loadConfig } from '../src/config/env.js'
import { generateReference, REFERENCE_PATTERN } from '../src/lib/reference.js'
import { escapeHtml } from '../src/services/email.js'
import { addDays, formatTime12, isRealDate, nowInNewYork } from '../src/lib/time.js'

describe('references', () => {
  it('are readable and unique enough', () => {
    const refs = new Set(Array.from({ length: 2000 }, generateReference))
    expect(refs.size).toBe(2000)
    for (const r of refs) expect(r).toMatch(REFERENCE_PATTERN)
  })
})

describe('time helpers', () => {
  it('use New York time', () => {
    expect(nowInNewYork(new Date('2026-07-04T03:30:00Z'))).toEqual({ date: '2026-07-03', time: '23:30' })
  })
  it('validate and add dates', () => {
    expect(isRealDate('2028-02-29')).toBe(true)
    expect(isRealDate('2027-02-29')).toBe(false)
    expect(addDays('2026-12-30', 3)).toBe('2027-01-02')
    expect(formatTime12('12:00')).toBe('12:00 PM')
  })
})

describe('email escaping', () => {
  it('neutralises HTML', () => {
    expect(escapeHtml(`<script>"x" & 'y'</script>`)).toBe('&lt;script&gt;&quot;x&quot; &amp; &#39;y&#39;&lt;/script&gt;')
  })
})

describe('configuration', () => {
  const base = { DATABASE_URL: 'postgres://x', JWT_SECRET: 'z'.repeat(40) }
  it('requires a strong JWT secret', () => {
    expect(() => loadConfig({ ...base, JWT_SECRET: 'short' })).toThrow(/JWT_SECRET/)
    expect(() => loadConfig({ ...base, NODE_ENV: 'production', JWT_SECRET: 'change-me-to-a-long-random-string-at-least-32-characters' })).toThrow(/production/)
  })
  it('parses origins and email settings', () => {
    const c = loadConfig({ ...base, CORS_ORIGINS: 'https://a.com/, https://b.com', SMTP_HOST: 'smtp.example.com', MAIL_FROM: 'x@y.z' })
    expect(c.corsOrigins).toEqual(['https://a.com', 'https://b.com'])
    expect(c.smtp?.host).toBe('smtp.example.com')
    expect(c.sendCustomerAck).toBe(true)
  })
})
