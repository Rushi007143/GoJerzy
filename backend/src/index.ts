import { createApp } from './app.js'
import { loadConfig, loadDotEnv } from './config/env.js'
import { runMigrations } from './db/migrate.js'
import { createPool } from './db/pool.js'

loadDotEnv()
const config = loadConfig()
const db = createPool(config.databaseUrl, config.databaseSsl)

await runMigrations(db)
const app = createApp({ db, config })
const server = app.listen(config.port, () => {
  console.log(`gojerzy API listening on port ${config.port} (${config.env})`)
  if (!config.smtp) console.warn('Email notifications are off: SMTP_HOST / MAIL_FROM not set.')
})

const shutdown = (signal: string) => {
  console.log(`${signal} received, shutting down`)
  server.close(() => db.end().finally(() => process.exit(0)))
  setTimeout(() => process.exit(1), 10_000).unref()
}
process.on('SIGTERM', () => shutdown('SIGTERM'))
process.on('SIGINT', () => shutdown('SIGINT'))
