import type { DB } from '../db/database';
import type { BookingRecord, BookingStatus } from './booking.types';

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
}
