import type { EventRepository } from './event.repository';
import { hasStarted, type EventRecord } from './event.types';
import type { CreateEventInput, SearchEventsInput, UpdateEventInput } from './event.schemas';
import { toCents, toCentsOrUndefined } from '../shared/money';
import { ConflictError, NotFoundError, ValidationError } from '../errors/app-error';

/** Business rules for events. Knows nothing about HTTP. */
export class EventService {
  constructor(
    private readonly events: EventRepository,
    /** Injected clock, so tests can control what "now" means. */
    private readonly now: () => Date,
  ) {}

  create(input: CreateEventInput): EventRecord {
    this.assertStartsInFuture(input.startsAt);
    this.assertCodeAvailable(input.code);

    const { price, ...rest } = input;
    return this.events.create({ ...rest, priceCents: toCents(price) });
  }

  /** Upcoming events matching the given filters (none = all upcoming), soonest first. */
  search(filters: SearchEventsInput): EventRecord[] {
    const { minPrice, maxPrice, ...rest } = filters;
    return this.events.search({
      ...rest,
      after: this.now().toISOString(),
      minPriceCents: toCentsOrUndefined(minPrice),
      maxPriceCents: toCentsOrUndefined(maxPrice),
    });
  }

  update(id: number, changes: UpdateEventInput): EventRecord {
    const existing = this.getById(id);
    if (changes.startsAt !== undefined) this.assertStartsInFuture(changes.startsAt);
    if (changes.code !== undefined) this.assertCodeAvailable(changes.code, id);

    const { price, ...rest } = changes;
    return this.events.update({
      ...existing,
      ...rest,
      ...(price !== undefined && { priceCents: toCents(price) }),
    });
  }

  /** Adds seats to an event that has not started yet. */
  addSeats(id: number, seats: number): EventRecord {
    const event = this.getById(id);
    if (hasStarted(event, this.now())) {
      throw new ConflictError('Event has already started');
    }
    return this.events.addSeats(id, seats);
  }

  delete(id: number): void {
    this.getById(id); // 404 if it does not exist
    this.events.delete(id);
  }

  /** Returns the event, or throws NotFoundError (→ 404). */
  getById(id: number): EventRecord {
    const event = this.events.findById(id);
    if (!event) {
      throw new NotFoundError('Event not found');
    }
    return event;
  }

  private assertStartsInFuture(startsAt: string): void {
    if (hasStarted({ startsAt }, this.now())) {
      throw new ValidationError([{ field: 'startsAt', message: 'Event must start in the future' }]);
    }
  }

  /** A code is available if no event uses it, or only the event being edited does. */
  private assertCodeAvailable(code: string, editingEventId?: number): void {
    const owner = this.events.findByCode(code);
    if (owner && owner.id !== editingEventId) {
      throw new ConflictError('Event code already exists');
    }
  }
}
