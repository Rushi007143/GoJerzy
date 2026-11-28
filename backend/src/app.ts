import cors from 'cors'
import express from 'express'
import helmet from 'helmet'
import type { Config } from './config/env.js'
import type { Db } from './db/pool.js'
import { errorHandler, notFoundHandler } from './middleware/errorHandler.js'
import { createRateLimits } from './middleware/rateLimits.js'
import { adminRoutes } from './routes/admin.js'
import { publicRoutes } from './routes/public.js'
import { createMailer, type Mailer } from './services/email.js'
import { UPLOAD_ROUTE } from './services/uploads.js'

export interface AppContext {
  db: Db
  config: Config
  mailer: Mailer
  limits: ReturnType<typeof createRateLimits>
  logger: Pick<Console, 'log' | 'warn' | 'error'>
}

export interface AppOptions {
  db: Db
  config: Config
  mailer?: Mailer
  rateLimit?: boolean
  logger?: AppContext['logger']
}

export function createApp({ db, config, mailer, rateLimit = true, logger = console }: AppOptions) {
  const ctx: AppContext = { db, config, mailer: mailer ?? createMailer(config, logger), limits: createRateLimits(rateLimit), logger }
  const app = express()

  app.disable('x-powered-by')
  app.set('trust proxy', config.trustProxy)
  app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } }))
  app.use(
    cors({
      origin: (origin, cb) => cb(null, !origin || config.corsOrigins.includes(origin)),
      methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'],
      allowedHeaders: ['Content-Type', 'Authorization'],
      maxAge: 600,
    }),
  )
  app.use(express.json({ limit: '200kb' }))

  // Photos uploaded in the admin. Served read-only with long caching (file names are random).
  app.use(
    UPLOAD_ROUTE,
    express.static(config.uploadDir, {
      index: false,
      dotfiles: 'deny',
      immutable: true,
      maxAge: '365d',
      setHeaders: (res) => res.setHeader('X-Content-Type-Options', 'nosniff'),
    }),
  )

  app.use('/api', publicRoutes(ctx))
  app.use('/api/admin', adminRoutes(ctx))
  app.use('/api', notFoundHandler)
  app.use(notFoundHandler)
  app.use(errorHandler(logger))
  return app
}
