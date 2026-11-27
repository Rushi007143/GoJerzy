import type { RequestHandler } from 'express'
import jwt from 'jsonwebtoken'
import type { Config } from '../config/env.js'
import type { Db } from '../db/pool.js'
import { HttpError } from '../lib/errors.js'

export interface AdminPrincipal {
  id: number
  email: string
  name: string | null
}

declare global {
  namespace Express {
    interface Request {
      admin?: AdminPrincipal
    }
  }
}

export function signToken(config: Config, admin: AdminPrincipal): string {
  return jwt.sign({ sub: String(admin.id), email: admin.email }, config.jwtSecret, {
    algorithm: 'HS256',
    expiresIn: config.jwtExpiresIn as jwt.SignOptions['expiresIn'],
    issuer: 'gojerzy-api',
    audience: 'gojerzy-admin',
  })
}

/** Requires a valid Bearer token for an admin user that still exists. */
export const requireAdmin =
  (config: Config, db: Db): RequestHandler =>
  async (req, _res, next) => {
    const header = req.get('authorization') ?? ''
    const [scheme, token] = header.split(' ')
    if (scheme !== 'Bearer' || !token) return next(new HttpError(401, 'Sign in to continue.'))
    let payload: jwt.JwtPayload
    try {
      payload = jwt.verify(token, config.jwtSecret, { algorithms: ['HS256'], issuer: 'gojerzy-api', audience: 'gojerzy-admin' }) as jwt.JwtPayload
    } catch {
      return next(new HttpError(401, 'Your session has expired. Please sign in again.'))
    }
    const id = Number(payload.sub)
    const { rows } = await db.query<AdminPrincipal>('SELECT id, email, name FROM admin_users WHERE id = $1', [id])
    if (!rows[0]) return next(new HttpError(401, 'Sign in to continue.'))
    req.admin = rows[0]
    next()
  }
