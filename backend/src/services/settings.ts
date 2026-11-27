import type { Db } from '../db/pool.js'
import { settingsSchema, type SiteSettings } from '../lib/schemas.js'

const KEY = 'site'

export const emptySettings = (): SiteSettings => settingsSchema.parse({ contact: {}, policies: {} })

export async function getSettings(db: Db): Promise<SiteSettings> {
  const { rows } = await db.query<{ value: unknown }>('SELECT value FROM settings WHERE key = $1', [KEY])
  if (!rows[0]) return emptySettings()
  const parsed = settingsSchema.safeParse(rows[0].value)
  return parsed.success ? parsed.data : emptySettings()
}

export async function saveSettings(db: Db, value: SiteSettings, adminId: number): Promise<SiteSettings> {
  await db.query(
    `INSERT INTO settings (key, value, updated_by) VALUES ($1, $2, $3)
     ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value, updated_by = EXCLUDED.updated_by, updated_at = now()`,
    [KEY, JSON.stringify(value), adminId],
  )
  return value
}

/** Public view: empty strings become null so the website falls back to its own values. */
export function publicSettings(s: SiteSettings) {
  const nullify = <T extends Record<string, string>>(o: T) =>
    Object.fromEntries(Object.entries(o).map(([k, v]) => [k, v || null])) as { [K in keyof T]: string | null }
  return { contact: nullify(s.contact), policies: nullify(s.policies) }
}
