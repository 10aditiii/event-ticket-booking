import type { EventRepository } from './event.repository';
import type { EventRecord } from './event.types';
import type { CreateEventInput } from './event.schemas';

/** Business rules for events. Knows nothing about HTTP. */
export class EventService {
  constructor(private readonly events: EventRepository) {}

  create(input: CreateEventInput): EventRecord {
    return this.events.create({
      code: input.code,
      name: input.name,
      venue: input.venue,
      category: input.category,
      startsAt: input.startsAt,
      priceCents: Math.round(input.price * 100),
      seatsAvailable: input.seatsAvailable,
    });
  }
}
