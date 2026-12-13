/** The kinds of event the system supports. */
export const EVENT_CATEGORIES = ['concert', 'conference', 'sports', 'theatre'] as const;
export type EventCategory = (typeof EVENT_CATEGORIES)[number];

/**
 * An event as the application stores it.
 * (Named EventRecord rather than Event to avoid clashing with the built-in DOM `Event` type.)
 */
export interface EventRecord {
  id: number;
  code: string;
  name: string;
  venue: string;
  category: EventCategory;
  /** ISO-8601 UTC date-time, e.g. "2030-06-01T19:30:00.000Z". */
  startsAt: string;
  /** Ticket price in cents (integer) to avoid floating-point errors. */
  priceCents: number;
  seatsAvailable: number;
}

/** An event as the API sends it to clients: price in normal currency units. */
export interface EventDto {
  id: number;
  code: string;
  name: string;
  venue: string;
  category: EventCategory;
  startsAt: string;
  price: number;
  seatsAvailable: number;
}
