export type BookingStatus = 'confirmed' | 'cancelled';

/** A booking as the application stores it (money in cents). */
export interface BookingRecord {
  id: number;
  userId: number;
  eventId: number;
  tickets: number;
  /** Ticket price at the time of booking × tickets, in cents. */
  totalPriceCents: number;
  status: BookingStatus;
  bookedAt: string;
  cancelledAt: string | null;
}
