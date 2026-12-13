import type { EventRepository } from './event.repository';
import type { EventRecord } from './event.types';
import type { CreateEventInput, UpdateEventInput } from './event.schemas';
import { toCents } from '../shared/money';
import { ConflictError, NotFoundError, ValidationError } from '../errors/app-error';

/** Business rules for events. Knows nothing about HTTP. */
export class EventService {
  constructor(
    private readonly events: EventRepository,
    /** Injected clock, so tests can control what "now" means. */
    private readonly now: () => Date,
  ) {}

  create(input: CreateEventInput): EventRecord {
    if (new Date(input.startsAt) <= this.now()) {
      throw new ValidationError([{ field: 'startsAt', message: 'Event must start in the future' }]);
    }

    if (this.events.findByCode(input.code)) {
      throw new ConflictError('Event code already exists');
    }

    const { price, ...rest } = input;
    return this.events.create({ ...rest, priceCents: toCents(price) });
  }

  /** All events that have not started yet, soonest first. */
  listUpcoming(): EventRecord[] {
    return this.events.findUpcoming(this.now().toISOString());
  }

  update(id: number, changes: UpdateEventInput): EventRecord {
    const existing = this.events.findById(id);
    if (!existing) {
      throw new NotFoundError('Event not found');
    }

    if (changes.startsAt !== undefined && new Date(changes.startsAt) <= this.now()) {
      throw new ValidationError([{ field: 'startsAt', message: 'Event must start in the future' }]);
    }

    if (changes.code !== undefined) {
      const owner = this.events.findByCode(changes.code);
      if (owner && owner.id !== id) {
        throw new ConflictError('Event code already exists');
      }
    }

    const { price, ...rest } = changes;
    return this.events.update({
      ...existing,
      ...rest,
      ...(price !== undefined && { priceCents: toCents(price) }),
    });
  }
}
