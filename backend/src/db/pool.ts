import pg from 'pg'

// Return DATE columns as 'YYYY-MM-DD' strings (no time-zone shifting) and
// BIGINT / COUNT(*) as numbers.
pg.types.setTypeParser(1082, (v) => v)
pg.types.setTypeParser(20, (v) => Number.parseInt(v, 10))

export type Db = pg.Pool

export function createPool(databaseUrl: string, ssl = false): Db {
  return new pg.Pool({
    connectionString: databaseUrl,
    ssl: ssl ? { rejectUnauthorized: true } : undefined,
    max: 10,
    idleTimeoutMillis: 30_000,
  })
}
