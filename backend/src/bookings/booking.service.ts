import type { BookingRepository } from './booking.repository';
import type { BookingRecord } from './booking.types';
import type { EventRepository } from '../events/event.repository';
import type { EventService } from '../events/event.service';

/** Business rules for bookings. Knows nothing about HTTP. */
export class BookingService {
  constructor(
    private readonly bookings: BookingRepository,
    private readonly events: EventRepository,
    private readonly eventService: EventService,
    private readonly now: () => Date,
  ) {}

  /** Books tickets for an event on behalf of a user. */
  book(userId: number, eventId: number, tickets: number): BookingRecord {
    const event = this.eventService.getById(eventId);

    this.events.updateSeats(eventId, event.seatsAvailable - tickets);

    return this.bookings.create({
      userId,
      eventId,
      tickets,
      totalPriceCents: event.priceCents * tickets,
      bookedAt: this.now().toISOString(),
    });
  }
}
