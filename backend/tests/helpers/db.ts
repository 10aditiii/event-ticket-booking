import type { DB } from '../../src/db/database';

/** The tables tests are allowed to count (a fixed list keeps the SQL safe). */
type Table = 'users' | 'events' | 'bookings';

/** Counts the rows in a table, so tests can prove what was (or wasn't) saved. */
export function countRows(db: DB, table: Table): number {
  const row = db.prepare(`SELECT COUNT(*) AS count FROM ${table}`).get() as { count: number };
  return row.count;
}
