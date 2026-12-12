import Database from 'better-sqlite3';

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

  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id            INTEGER PRIMARY KEY AUTOINCREMENT,
      name          TEXT    NOT NULL,
      email         TEXT    NOT NULL UNIQUE COLLATE NOCASE,
      password_hash TEXT    NOT NULL,
      role          TEXT    NOT NULL DEFAULT 'user' CHECK (role IN ('user', 'admin')),
      created_at    TEXT    NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
    );

    CREATE TABLE IF NOT EXISTS events (
      id              INTEGER PRIMARY KEY AUTOINCREMENT,
      code            TEXT    NOT NULL UNIQUE,
      name            TEXT    NOT NULL,
      venue           TEXT    NOT NULL,
      category        TEXT    NOT NULL CHECK (category IN ('concert', 'conference', 'sports', 'theatre')),
      starts_at       TEXT    NOT NULL,
      price_cents     INTEGER NOT NULL CHECK (price_cents >= 0),
      seats_available INTEGER NOT NULL CHECK (seats_available >= 0),
      created_at      TEXT    NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
    );

    CREATE TABLE IF NOT EXISTS bookings (
      id                INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id           INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      event_id          INTEGER NOT NULL REFERENCES events(id) ON DELETE CASCADE,
      tickets           INTEGER NOT NULL CHECK (tickets >= 1),
      total_price_cents INTEGER NOT NULL CHECK (total_price_cents >= 0),
      status            TEXT    NOT NULL DEFAULT 'confirmed' CHECK (status IN ('confirmed', 'cancelled')),
      booked_at         TEXT    NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
      cancelled_at      TEXT
    );

    CREATE INDEX IF NOT EXISTS idx_bookings_user_id ON bookings(user_id);
  `);

  return db;
}