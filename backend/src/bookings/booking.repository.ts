import type { DB } from '../db/database';
import type { EventCategory } from '../events/event.types';
import type { BookingRecord, BookingStatus, BookingWithEvent } from './booking.types';

/** A row exactly as stored in SQLite (snake_case columns). */
interface BookingRow {
  id: number;
  user_id: number;
  event_id: number;
  tickets: number;
  total_price_cents: number;
  status: BookingStatus;
  booked_at: string;
  cancelled_at: string | null;
}

function toBookingRecord(row: BookingRow): BookingRecord {
  return {
    id: row.id,
    userId: row.user_id,
    eventId: row.event_id,
    tickets: row.tickets,
    totalPriceCents: row.total_price_cents,
    status: row.status,
    bookedAt: row.booked_at,
    cancelledAt: row.cancelled_at,
  };
}

/** A booking row joined with the columns of its event (prefixed event_). */
interface BookingWithEventRow extends BookingRow {
  event_code: string;
  event_name: string;
  event_venue: string;
  event_category: EventCategory;
  event_starts_at: string;
}

function toBookingWithEvent(row: BookingWithEventRow): BookingWithEvent {
  return {
    ...toBookingRecord(row),
    event: {
      id: row.event_id,
      code: row.event_code,
      name: row.event_name,
      venue: row.event_venue,
      category: row.event_category,
      startsAt: row.event_starts_at,
    },
  };
}

export type NewBooking = Pick<
  BookingRecord,
  'userId' | 'eventId' | 'tickets' | 'totalPriceCents' | 'bookedAt'
>;

/** Data access for the bookings table. Contains SQL and nothing else. */
export class BookingRepository {
  constructor(private readonly db: DB) {}

  /** Saves a new, confirmed booking. */
  create(booking: NewBooking): BookingRecord {
    const row = this.db
      .prepare(
        `INSERT INTO bookings (user_id, event_id, tickets, total_price_cents, status, booked_at)
         VALUES (?, ?, ?, ?, 'confirmed', ?)
         RETURNING *`,
      )
      .get(
        booking.userId,
        booking.eventId,
        booking.tickets,
        booking.totalPriceCents,
        booking.bookedAt,
      ) as BookingRow;

    return toBookingRecord(row);
  }

  /** All bookings of one user, newest first, each joined with its event. */
  findByUserWithEvents(userId: number): BookingWithEvent[] {
    const rows = this.db
      .prepare(
        `SELECT b.*, e.code AS event_code, e.name AS event_name, e.venue AS event_venue,
                e.category AS event_category, e.starts_at AS event_starts_at
         FROM bookings b
         JOIN events e ON e.id = b.event_id
         WHERE b.user_id = ?
         ORDER BY b.booked_at DESC, b.id DESC`,
      )
      .all(userId) as BookingWithEventRow[];

    return rows.map(toBookingWithEvent);
  }

  /** Returns the booking with this id, or undefined if there is none. */
  findById(id: number): BookingRecord | undefined {
    const row = this.db.prepare('SELECT * FROM bookings WHERE id = ?').get(id) as
      | BookingRow
      | undefined;

    return row ? toBookingRecord(row) : undefined;
  }

  /** Marks a booking as cancelled at the given time and returns it. */
  markCancelled(id: number, cancelledAt: string): BookingRecord {
    const row = this.db
      .prepare(
        `UPDATE bookings SET status = 'cancelled', cancelled_at = ?
         WHERE id = ?
         RETURNING *`,
      )
      .get(cancelledAt, id) as BookingRow;

    return toBookingRecord(row);
  }
}
