/** Shapes of the data the backend API sends and receives (mirrors the backend DTOs). */

export type Role = 'user' | 'admin';

export interface User {
  id: number;
  name: string;
  email: string;
  role: Role;
}

export interface LoginResponse {
  token: string;
  user: User;
}

export const EVENT_CATEGORIES = ['concert', 'conference', 'sports', 'theatre'] as const;
export type EventCategory = (typeof EVENT_CATEGORIES)[number];

/** An event as the API returns it. Named AppEvent to avoid clashing with the DOM `Event`. */
export interface AppEvent {
  id: number;
  code: string;
  name: string;
  venue: string;
  category: EventCategory;
  /** ISO-8601 UTC date-time. */
  startsAt: string;
  price: number;
  seatsAvailable: number;
}

export type BookingStatus = 'confirmed' | 'cancelled';

export interface Booking {
  id: number;
  eventId: number;
  userId: number;
  tickets: number;
  totalPrice: number;
  status: BookingStatus;
  bookedAt: string;
  cancelledAt: string | null;
}

/** A booking in "My Bookings": includes a summary of its event. */
export interface MyBooking extends Booking {
  event: Pick<AppEvent, 'id' | 'code' | 'name' | 'venue' | 'category' | 'startsAt'>;
}
