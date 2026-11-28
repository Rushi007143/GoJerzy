import path from 'node:path'
import { z } from 'zod'

const bool = z
  .enum(['true', 'false', '1', '0', ''])
  .optional()
  .transform((v) => v === 'true' || v === '1')

const optional = z
  .string()
  .optional()
  .transform((v) => (v && v.trim() ? v.trim() : undefined))

const schema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().positive().default(4000),
  DATABASE_URL: z.string().min(1, 'DATABASE_URL is required'),
  DATABASE_SSL: bool,
  CORS_ORIGINS: z.string().default('http://localhost:5173'),
  TRUST_PROXY: z.coerce.number().int().min(0).max(10).default(0),
  JWT_SECRET: z.string().min(32, 'JWT_SECRET must be at least 32 characters'),
  JWT_EXPIRES_IN: z.string().default('8h'),
  SMTP_HOST: optional,
  SMTP_PORT: z.coerce.number().int().positive().default(587),
  SMTP_SECURE: bool,
  SMTP_USER: optional,
  SMTP_PASS: optional,
  MAIL_FROM: optional,
  BUSINESS_NOTIFY_EMAIL: optional,
  SEND_CUSTOMER_ACK: z
    .enum(['true', 'false', '1', '0', ''])
    .optional()
    .transform((v) => v === undefined || v === '' || v === 'true' || v === '1'),
  SITE_URL: z.string().default('http://localhost:5173'),
  UPLOAD_DIR: z.string().default('uploads'),
  PUBLIC_API_URL: optional,
})

export type Config = ReturnType<typeof loadConfig>

export function loadConfig(env: NodeJS.ProcessEnv = process.env) {
  const parsed = schema.safeParse(env)
  if (!parsed.success) {
    const lines = parsed.error.issues.map((i) => `  - ${i.path.join('.')}: ${i.message}`)
    throw new Error(`Invalid configuration:\n${lines.join('\n')}`)
  }
  const c = parsed.data
  if (c.NODE_ENV === 'production' && /change-me/i.test(c.JWT_SECRET)) {
    throw new Error('Invalid configuration: set JWT_SECRET to a long random value in production')
  }
  return {
    env: c.NODE_ENV,
    port: c.PORT,
    databaseUrl: c.DATABASE_URL,
    databaseSsl: c.DATABASE_SSL,
    corsOrigins: c.CORS_ORIGINS.split(',')
      .map((o) => o.trim().replace(/\/+$/, ''))
      .filter(Boolean),
    trustProxy: c.TRUST_PROXY,
    jwtSecret: c.JWT_SECRET,
    jwtExpiresIn: c.JWT_EXPIRES_IN,
    smtp: c.SMTP_HOST ? { host: c.SMTP_HOST, port: c.SMTP_PORT, secure: c.SMTP_SECURE, user: c.SMTP_USER, pass: c.SMTP_PASS } : null,
    mailFrom: c.MAIL_FROM,
    notifyEmail: c.BUSINESS_NOTIFY_EMAIL,
    sendCustomerAck: c.SEND_CUSTOMER_ACK,
    siteUrl: c.SITE_URL.replace(/\/+$/, ''),
    uploadDir: path.resolve(c.UPLOAD_DIR),
    publicApiUrl: c.PUBLIC_API_URL?.replace(/\/+$/, '').replace(/\/api$/, ''),
  }
}

/** Loads backend/.env when present (Node 20.12+). Real environment variables win. */
export function loadDotEnv() {
  try {
    process.loadEnvFile()
  } catch {
    /* no .env file — rely on the environment */
  }
}
