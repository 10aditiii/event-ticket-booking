import { createDatabase, type DB } from '../../src/db/database';

/** Test helper: inserts a minimal valid event with the given code. */
function insertEvent(db: DB, code: string) {
  db.prepare(
    `INSERT INTO events (code, name, venue, category, starts_at, price_cents, seats_available)
     VALUES (?, 'Rock Night', 'City Arena', 'concert', '2030-01-01T19:00:00.000Z', 5000, 100)`,
  ).run(code);
}

describe('createDatabase', () => {
  let db: DB;

  // A fresh in-memory database before every test = no test can affect another.
  beforeEach(() => {
    db = createDatabase(':memory:');
  });

  afterEach(() => {
    db.close();
  });

  it('creates the users, events and bookings tables', () => {
    const rows = db
      .prepare(
        `SELECT name FROM sqlite_master
         WHERE type = 'table' AND name NOT LIKE 'sqlite_%'
         ORDER BY name`,
      )
      .all() as { name: string }[];

    expect(rows.map((row) => row.name)).toEqual(['bookings', 'events', 'users']);
  });

  it('rejects two events with the same event code', () => {
    insertEvent(db, 'ROCK-2030');

    expect(() => insertEvent(db, 'ROCK-2030')).toThrow(/UNIQUE constraint failed: events\.code/);
  });

  it('rejects a booking that points to a user or event that does not exist', () => {
    const insertOrphanBooking = () =>
      db
        .prepare(
          `INSERT INTO bookings (user_id, event_id, tickets, total_price_cents)
           VALUES (999, 999, 1, 5000)`,
        )
        .run();

    expect(insertOrphanBooking).toThrow(/FOREIGN KEY constraint failed/);
  });
});