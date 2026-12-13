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

  /** Events starting after the given moment, soonest first. */
  findUpcoming(after: string): EventRecord[] {
    const rows = this.db
      .prepare('SELECT * FROM events WHERE starts_at > ? ORDER BY starts_at ASC, id ASC')
      .all(after) as EventRow[];

    return rows.map(toEventRecord);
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
    const conditions = ['starts_at > ?'];
    const params: (string | number)[] = [filters.after];

    if (filters.name) {
      // LIKE is case-insensitive for ASCII letters in SQLite.
      conditions.push("name LIKE ? ESCAPE '\\'");
      params.push(`%${escapeLike(filters.name)}%`);
    }
    if (filters.venue) {
      conditions.push("venue LIKE ? ESCAPE '\\'");
      params.push(`%${escapeLike(filters.venue)}%`);
    }
    if (filters.category) {
      conditions.push('category = ?');
      params.push(filters.category);
    }

    const rows = this.db
      .prepare(
        `SELECT * FROM events WHERE ${conditions.join(' AND ')} ORDER BY starts_at ASC, id ASC`,
      )
      .all(...params) as EventRow[];

    return rows.map(toEventRecord);
  }
}
