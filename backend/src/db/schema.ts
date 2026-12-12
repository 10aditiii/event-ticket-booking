/**
 * SQL that creates every table the app needs.
 * Uses IF NOT EXISTS so it is safe to run on every startup.
 *
 * Conventions:
 *  - Money is stored as integer cents (avoids floating-point rounding errors).
 *  - Dates are ISO-8601 UTC strings, which sort correctly as text.
 */
export const SCHEMA_SQL = `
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
`;