import type { BookingRepository } from './booking.repository';
import type { BookingRecord, BookingWithEvent } from './booking.types';
import type { EventRepository } from '../events/event.repository';
import type { EventService } from '../events/event.service';
import { hasStarted, type EventRecord } from '../events/event.types';
import type { Transaction } from '../db/database';
import { ConflictError, ForbiddenError, NotFoundError } from '../errors/app-error';

/** Business rules for bookings. Knows nothing about HTTP. */
export class BookingService {
  constructor(
    private readonly bookings: BookingRepository,
    private readonly events: EventRepository,
    private readonly eventService: EventService,
    private readonly inTransaction: Transaction,
    private readonly now: () => Date,
  ) {}

  /**
   * Books tickets for an event on behalf of a user.
   * Seat reservation and the booking record are written in one transaction:
   * either both happen or neither does.
   */
  book(userId: number, eventId: number, tickets: number): BookingRecord {
    return this.inTransaction(() => {
      const event = this.eventService.getById(eventId);
      if (hasStarted(event, this.now())) {
        throw new ConflictError('Event has already started');
      }
      this.assertSeatsAvailable(event, tickets);

      if (!this.events.reserveSeats(eventId, tickets)) {
        // Only reachable if seats changed between the check above and the update.
        throw new ConflictError('Not enough seats left');
      }

      return this.bookings.create({
        userId,
        eventId,
        tickets,
        totalPriceCents: event.priceCents * tickets,
        bookedAt: this.now().toISOString(),
      });
    });
  }

  /**
   * Cancels a booking. Only its owner may do this, only once, and only before
   * the event starts. The tickets go back to the event's seats.
   */
  cancel(userId: number, bookingId: number): BookingRecord {
    return this.inTransaction(() => {
      const booking = this.getCancellableBooking(userId, bookingId);

      const cancelled = this.bookings.markCancelled(bookingId, this.now().toISOString());
      this.events.releaseSeats(booking.eventId, booking.tickets);
      return cancelled;
    });
  }

  /** Loads a booking and checks every cancellation rule, in the order a user would expect. */
  private getCancellableBooking(userId: number, bookingId: number): BookingRecord {
    const booking = this.bookings.findById(bookingId);
    if (!booking) {
      throw new NotFoundError('Booking not found');
    }
    if (booking.userId !== userId) {
      throw new ForbiddenError('You can only cancel your own bookings');
    }
    if (booking.status === 'cancelled') {
      throw new ConflictError('Booking is already cancelled');
    }
    if (hasStarted(this.eventService.getById(booking.eventId), this.now())) {
      throw new ConflictError('Event has already started');
    }
    return booking;
  }

  /** The user's own bookings, newest first. */
  listForUser(userId: number): BookingWithEvent[] {
    return this.bookings.findByUserWithEvents(userId);
  }

  /** Throws a 409 with a helpful message if the event cannot supply `tickets` seats. */
  private assertSeatsAvailable(event: EventRecord, tickets: number): void {
    if (event.seatsAvailable === 0) {
      throw new ConflictError('Event is sold out');
    }
    if (tickets > event.seatsAvailable) {
      const seats = event.seatsAvailable === 1 ? 'seat' : 'seats';
      throw new ConflictError(`Only ${event.seatsAvailable} ${seats} left`);
    }
  }
}
