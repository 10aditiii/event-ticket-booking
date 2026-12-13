import type { DB } from '../db/database';
import type { EventCategory, EventRecord } from './event.types';

/** A row exactly as stored in SQLite (snake_case columns). */
interface EventRow {
  id: number;
  code: string;
  name: string;
  venue: string;
  category: EventCategory;
  starts_at: string;
  price_cents: number;
  seats_available: number;
}

function toEventRecord(row: EventRow): EventRecord {
  return {
    id: row.id,
    code: row.code,
    name: row.name,
    venue: row.venue,
    category: row.category,
    startsAt: row.starts_at,
    priceCents: row.price_cents,
    seatsAvailable: row.seats_available,
  };
}

export type NewEvent = Omit<EventRecord, 'id'>;

/** Filters for EventRepository.search. Every field is optional except `after`. */
export interface EventSearchFilters {
  /** Only events starting strictly after this ISO moment (i.e. upcoming ones). */
  after: string;
  name?: string;
  venue?: string;
  category?: EventCategory;
  /** Only events starting at or after this ISO moment. */
  from?: string;
  /** Only events starting at or before this ISO moment. */
  to?: string;
  minPriceCents?: number;
  maxPriceCents?: number;
}

/**
 * Escapes the LIKE wildcards % and _ (and the escape character itself),
 * so user input is matched literally.
 */
function escapeLike(text: string): string {
  return text.replace(/[\\%_]/g, (char) => `\\${char}`);
}

/** Data access for the events table. Contains SQL and nothing else. */
export class EventRepository {
  constructor(private readonly db: DB) {}

  create(event: NewEvent): EventRecord {
    const row = this.db
      .prepare(
        `INSERT INTO events (code, name, venue, category, starts_at, price_cents, seats_available)
         VALUES (?, ?, ?, ?, ?, ?, ?)
         RETURNING *`,
      )
      .get(
        event.code,
        event.name,
        event.venue,
        event.category,
        event.startsAt,
        event.priceCents,
        event.seatsAvailable,
      ) as EventRow;

    return toEventRecord(row);
  }

  /** Returns the event with this code, or undefined if there is none. */
  findByCode(code: string): EventRecord | undefined {
    const row = this.db.prepare('SELECT * FROM events WHERE code = ?').get(code) as
      | EventRow
      | undefined;

    return row ? toEventRecord(row) : undefined;
  }

  /** Returns the event with this id, or undefined if there is none. */
  findById(id: number): EventRecord | undefined {
    const row = this.db.prepare('SELECT * FROM events WHERE id = ?').get(id) as
      | EventRow
      | undefined;

    return row ? toEventRecord(row) : undefined;
  }

  /** Saves every editable column of the event and returns the stored result. */
  update(event: EventRecord): EventRecord {
    const row = this.db
      .prepare(
        `UPDATE events
         SET code = ?, name = ?, venue = ?, category = ?, starts_at = ?, price_cents = ?
         WHERE id = ?
         RETURNING *`,
      )
      .get(
        event.code,
        event.name,
        event.venue,
        event.category,
        event.startsAt,
        event.priceCents,
        event.id,
      ) as EventRow;

    return toEventRecord(row);
  }

  /** Deletes the event (its bookings go too, via ON DELETE CASCADE). */
  delete(id: number): void {
    this.db.prepare('DELETE FROM events WHERE id = ?').run(id);
  }

  /** Upcoming events matching every given filter, soonest first. */
  search(filters: EventSearchFilters): EventRecord[] {
    const conditions: string[] = [];
    const params: (string | number)[] = [];

    /** Adds one "column <operator> ?" condition with its value. */
    const where = (condition: string, value: string | number) => {
      conditions.push(condition);
      params.push(value);
    };

    where('starts_at > ?', filters.after);
    // LIKE is case-insensitive for ASCII letters in SQLite; ESCAPE makes \% and \_ literal.
    if (filters.name) where("name LIKE ? ESCAPE '\\'", `%${escapeLike(filters.name)}%`);
    if (filters.venue) where("venue LIKE ? ESCAPE '\\'", `%${escapeLike(filters.venue)}%`);
    if (filters.category) where('category = ?', filters.category);
    if (filters.from) where('starts_at >= ?', filters.from);
    if (filters.to) where('starts_at <= ?', filters.to);
    if (filters.minPriceCents !== undefined) where('price_cents >= ?', filters.minPriceCents);
    if (filters.maxPriceCents !== undefined) where('price_cents <= ?', filters.maxPriceCents);

    const rows = this.db
      .prepare(
        `SELECT * FROM events WHERE ${conditions.join(' AND ')} ORDER BY starts_at ASC, id ASC`,
      )
      .all(...params) as EventRow[];

    return rows.map(toEventRecord);
  }

  /**
   * Takes `count` seats away in a single SQL statement, but only if that many are free.
   * Returns false (and changes nothing) if there were not enough seats.
   * Doing the check inside the UPDATE means two bookings can never both take the last seat.
   */
  reserveSeats(id: number, count: number): boolean {
    const result = this.db
      .prepare(
        `UPDATE events SET seats_available = seats_available - ?
         WHERE id = ? AND seats_available >= ?`,
      )
      .run(count, id, count);

    return result.changes === 1;
  }

  /** Gives seats back (e.g. when a booking is cancelled). */
  releaseSeats(id: number, count: number): void {
    this.db
      .prepare('UPDATE events SET seats_available = seats_available + ? WHERE id = ?')
      .run(count, id);
  }

  /** Adds seats in one SQL statement and returns the updated event. */
  addSeats(id: number, count: number): EventRecord {
    const row = this.db
      .prepare('UPDATE events SET seats_available = seats_available + ? WHERE id = ? RETURNING *')
      .get(count, id) as EventRow;

    return toEventRecord(row);
  }

  /** How many events exist in total (past and upcoming). */
  count(): number {
    const row = this.db.prepare('SELECT COUNT(*) AS count FROM events').get() as { count: number };
    return row.count;
  }
}
