/**
 * Creates (or resets the password of) an admin user.
 *   npm run admin:create -- --email owner@gojerzy.com --name "Owner"
 * The password is read from ADMIN_PASSWORD, or prompted for (hidden) if unset.
 */
import bcrypt from 'bcryptjs'
import { parseArgs } from 'node:util'
import { createInterface } from 'node:readline/promises'
import { stdin, stdout } from 'node:process'
import { loadConfig, loadDotEnv } from '../config/env.js'
import { runMigrations } from '../db/migrate.js'
import { createPool } from '../db/pool.js'

async function promptHidden(question: string): Promise<string> {
  const rl = createInterface({ input: stdin, output: stdout, terminal: true })
  const write = (rl as unknown as { _writeToOutput: (s: string) => void })._writeToOutput
  ;(rl as unknown as { _writeToOutput: (s: string) => void })._writeToOutput = (s: string) => {
    if (s.startsWith(question)) write.call(rl, s)
  }
  const answer = await rl.question(question)
  rl.close()
  stdout.write('\n')
  return answer
}

loadDotEnv()
const { values } = parseArgs({ options: { email: { type: 'string' }, name: { type: 'string' } } })
const email = values.email?.trim().toLowerCase()
if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
  console.error('Usage: npm run admin:create -- --email you@example.com [--name "Your Name"]')
  process.exit(1)
}
const password = process.env.ADMIN_PASSWORD ?? (await promptHidden('Password (min 12 characters): '))
if (password.length < 12) {
  console.error('Password must be at least 12 characters.')
  process.exit(1)
}

const config = loadConfig()
const db = createPool(config.databaseUrl, config.databaseSsl)
try {
  await runMigrations(db, () => {})
  const hash = await bcrypt.hash(password, 12)
  const { rows } = await db.query<{ id: number; created: boolean }>(
    `INSERT INTO admin_users (email, password_hash, name) VALUES ($1, $2, $3)
     ON CONFLICT ((lower(email))) DO UPDATE SET password_hash = EXCLUDED.password_hash, name = COALESCE(EXCLUDED.name, admin_users.name)
     RETURNING id, (xmax = 0) AS created`,
    [email, hash, values.name ?? null],
  )
  console.log(rows[0].created ? `Created admin ${email}` : `Updated password for ${email}`)
} finally {
  await db.end()
}
