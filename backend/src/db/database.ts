import Database from 'better-sqlite3';
import { SCHEMA_SQL } from './schema';

/** The database connection type used throughout the app. */
export type DB = Database.Database;

/** How long a connection waits for another connection's write to finish before giving up. */
const BUSY_TIMEOUT_MS = 5000;

/**
 * Opens (or creates) a SQLite database and makes sure all tables exist.
 * @param filename Path to the database file, or ':memory:' for tests.
 */
export function createDatabase(filename: string): DB {
  const db = new Database(filename, { timeout: BUSY_TIMEOUT_MS });

  // Write-ahead logging: readers keep working while one connection writes.
  // (In-memory databases have no journal file, so they simply ignore this.)
  db.pragma('journal_mode = WAL');

  // SQLite does NOT enforce foreign keys unless we switch them on per connection.
  db.pragma('foreign_keys = ON');

  db.exec(SCHEMA_SQL);

  return db;
}
/** Runs a piece of work so that all of its database writes succeed or fail together. */
export type Transaction = <T>(work: () => T) => T;

/**
 * Creates a Transaction runner for a database. If `work` throws, every write it
 * made is rolled back, so the database is never left half-updated.
 */
export function createTransaction(db: DB): Transaction {
  return (work) => db.transaction(work)();
}
