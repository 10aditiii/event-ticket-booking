import { fromCents } from '../shared/money';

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

/** Converts the stored event into the shape the API returns. */
export function toEventDto(event: EventRecord): EventDto {
  return {
    id: event.id,
    code: event.code,
    name: event.name,
    venue: event.venue,
    category: event.category,
    startsAt: event.startsAt,
    price: fromCents(event.priceCents),
    seatsAvailable: event.seatsAvailable,
  };
}

/**
 * True once an event's start time has been reached. An event starting at this
 * exact moment counts as started (it can no longer be booked or moved into the past).
 */
export function hasStarted(event: Pick<EventRecord, 'startsAt'>, now: Date): boolean {
  return new Date(event.startsAt) <= now;
}
