import { readdirSync, readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import type { Db } from './pool.js'

const migrationsDir = new URL('./migrations/', import.meta.url)

/** Applies any SQL files in db/migrations that haven't run yet, in name order, each in a transaction. */
export async function runMigrations(db: Db, log: (msg: string) => void = console.log): Promise<string[]> {
  await db.query(`CREATE TABLE IF NOT EXISTS schema_migrations (name TEXT PRIMARY KEY, applied_at TIMESTAMPTZ NOT NULL DEFAULT now())`)
  const { rows } = await db.query<{ name: string }>('SELECT name FROM schema_migrations')
  const done = new Set(rows.map((r) => r.name))
  const files = readdirSync(migrationsDir)
    .filter((f) => f.endsWith('.sql'))
    .sort()
  const applied: string[] = []
  for (const file of files) {
    if (done.has(file)) continue
    const sql = readFileSync(new URL(file, migrationsDir), 'utf8')
    const client = await db.connect()
    try {
      await client.query('BEGIN')
      await client.query(sql)
      await client.query('INSERT INTO schema_migrations (name) VALUES ($1)', [file])
      await client.query('COMMIT')
      applied.push(file)
      log(`Applied migration ${file}`)
    } catch (err) {
      await client.query('ROLLBACK')
      throw new Error(`Migration ${file} failed: ${(err as Error).message}`)
    } finally {
      client.release()
    }
  }
  if (applied.length === 0) log('Database is up to date')
  return applied
}

// CLI: `npm run db:migrate`
if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const { loadConfig, loadDotEnv } = await import('../config/env.js')
  const { createPool } = await import('./pool.js')
  loadDotEnv()
  const config = loadConfig()
  const db = createPool(config.databaseUrl, config.databaseSsl)
  try {
    await runMigrations(db)
  } catch (err) {
    console.error((err as Error).message)
    process.exitCode = 1
  } finally {
    await db.end()
  }
}
