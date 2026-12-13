import type { EventRepository } from './event.repository';
import type { EventRecord } from './event.types';
import type { CreateEventInput } from './event.schemas';
import { toCents } from '../shared/money';

/** Business rules for events. Knows nothing about HTTP. */
export class EventService {
  constructor(private readonly events: EventRepository) {}

  create(input: CreateEventInput): EventRecord {
    const { price, ...rest } = input;
    return this.events.create({ ...rest, priceCents: toCents(price) });
  }
}
