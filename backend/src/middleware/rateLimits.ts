import type { RequestHandler } from 'express'
import { rateLimit } from 'express-rate-limit'

const noop: RequestHandler = (_req, _res, next) => next()

const make = (windowMinutes: number, limit: number, message: string, extra: Partial<Parameters<typeof rateLimit>[0]> = {}) =>
  rateLimit({
    windowMs: windowMinutes * 60_000,
    limit,
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    message: { error: message },
    ...extra,
  })

export function createRateLimits(enabled: boolean) {
  if (!enabled) return { publicRead: noop, booking: noop, contact: noop, login: noop, admin: noop }
  return {
    publicRead: make(1, 120, 'Too many requests. Please slow down.'),
    booking: make(60, 10, 'Too many booking requests from this device. Please wait a while or contact us directly.'),
    contact: make(15, 5, 'Too many messages from this device. Please wait a few minutes and try again.'),
    login: make(15, 10, 'Too many sign-in attempts. Please wait 15 minutes and try again.', { skipSuccessfulRequests: true }),
    admin: make(15, 600, 'Too many requests. Please slow down.'),
  }
}
