import { fromCents } from '../shared/money';
import type { EventCategory } from '../events/event.types';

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

/** The event details shown next to a booking in "My Bookings". */
export interface BookedEventSummary {
  id: number;
  code: string;
  name: string;
  venue: string;
  category: EventCategory;
  startsAt: string;
}

/** A booking together with a summary of the event it is for. */
export interface BookingWithEvent extends BookingRecord {
  event: BookedEventSummary;
}

/** A booking as the API sends it to clients: total in normal currency units. */
export interface BookingDto {
  id: number;
  eventId: number;
  userId: number;
  tickets: number;
  totalPrice: number;
  status: BookingStatus;
  bookedAt: string;
  cancelledAt: string | null;
}

/** Converts the stored booking into the shape the API returns. */
export function toBookingDto(booking: BookingRecord): BookingDto {
  return {
    id: booking.id,
    eventId: booking.eventId,
    userId: booking.userId,
    tickets: booking.tickets,
    totalPrice: fromCents(booking.totalPriceCents),
    status: booking.status,
    bookedAt: booking.bookedAt,
    cancelledAt: booking.cancelledAt,
  };
}

/** A booking in the "My Bookings" response: the booking plus its event summary. */
export interface MyBookingDto extends BookingDto {
  event: BookedEventSummary;
}

export function toMyBookingDto(booking: BookingWithEvent): MyBookingDto {
  return { ...toBookingDto(booking), event: booking.event };
}
