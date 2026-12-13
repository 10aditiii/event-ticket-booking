import type { EventRepository } from './event.repository';
import type { EventService } from './event.service';
import type { CreateEventInput } from './event.schemas';

const DAY_MS = 24 * 60 * 60 * 1000;

/** A sample event, scheduled relative to "now" so it is always upcoming. */
type DemoEvent = Omit<CreateEventInput, 'startsAt'> & { daysFromNow: number; hourUtc: number };

/** The moment `days` days after `now`, at the given hour (UTC). */
function daysFromNowAt(now: Date, days: number, hourUtc: number): string {
  const start = new Date(now.getTime() + days * DAY_MS);
  start.setUTCHours(hourUtc, 0, 0, 0);
  return start.toISOString();
}

const DEMO_EVENTS: DemoEvent[] = [
  { code: 'ROCK-NIGHT', name: 'Rock Night Live', venue: 'City Arena', category: 'concert', price: 1499, seatsAvailable: 250, daysFromNow: 7, hourUtc: 14 },
  { code: 'JAZZ-EVE', name: 'Jazz by the Lake', venue: 'Lakeside Amphitheatre', category: 'concert', price: 899, seatsAvailable: 120, daysFromNow: 12, hourUtc: 13 },
  { code: 'DEVCONF', name: 'DevConf India', venue: 'International Convention Centre', category: 'conference', price: 2999, seatsAvailable: 500, daysFromNow: 20, hourUtc: 4 },
  { code: 'AI-SUMMIT', name: 'Applied AI Summit', venue: 'Tech Park Auditorium', category: 'conference', price: 3499, seatsAvailable: 300, daysFromNow: 35, hourUtc: 4 },
  { code: 'CUP-FINAL', name: 'City Cup Final', venue: 'National Stadium', category: 'sports', price: 650, seatsAvailable: 1000, daysFromNow: 15, hourUtc: 12 },
  { code: 'MARATHON', name: 'Sunrise Marathon', venue: 'Marine Drive', category: 'sports', price: 300, seatsAvailable: 2, daysFromNow: 25, hourUtc: 1 },
  { code: 'HAMLET', name: 'Hamlet', venue: 'Royal Opera House', category: 'theatre', price: 1200, seatsAvailable: 80, daysFromNow: 10, hourUtc: 14 },
  { code: 'MUSICAL', name: 'The Monsoon Musical', venue: 'Prithvi Theatre', category: 'theatre', price: 750, seatsAvailable: 0, daysFromNow: 18, hourUtc: 13 },
];

/**
 * Fills an EMPTY database with sample events so the app has something to show.
 * Goes through EventService, so every sample obeys the normal event rules.
 * Returns how many events were created (0 if events already existed).
 */
export function seedDemoEvents(service: EventService, repository: EventRepository, now: Date): number {
  if (repository.count() > 0) {
    return 0;
  }

  for (const { daysFromNow, hourUtc, ...event } of DEMO_EVENTS) {
    service.create({ ...event, startsAt: daysFromNowAt(now, daysFromNow, hourUtc) });
  }

  return DEMO_EVENTS.length;
}
