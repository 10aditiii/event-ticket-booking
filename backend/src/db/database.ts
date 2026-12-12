import Database from 'better-sqlite3';
import { SCHEMA_SQL } from './schema';

/** The database connection type used throughout the app. */
export type DB = Database.Database;

/**
 * Opens (or creates) a SQLite database and makes sure all tables exist.
 * @param filename Path to the database file, or ':memory:' for tests.
 */
export function createDatabase(filename: string): DB {
  const db = new Database(filename);

  // SQLite does NOT enforce foreign keys unless we switch them on per connection.
  db.pragma('foreign_keys = ON');

  db.exec(SCHEMA_SQL);

  return db;
}