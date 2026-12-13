import { Router, type RequestHandler } from 'express';
import type { BookingService } from './booking.service';
import { bookTicketsSchema } from './booking.schemas';
import { validate } from '../validation/validate';
import { idParamSchema } from '../validation/fields';

/**
 * HTTP layer for bookings. Mounted at /api because its URLs live under
 * both /api/events/:id/book and (later) /api/bookings.
 */
export function createBookingRouter(
  bookingService: BookingService,
  authenticate: RequestHandler,
): Router {
  const router = Router();

  router.post('/events/:id/book', authenticate, (req, res) => {
    const { id: eventId } = validate(idParamSchema, req.params);
    const { tickets } = validate(bookTicketsSchema, req.body);
    const booking = bookingService.book(req.user!.id, eventId, tickets);
    res.status(201).json({
      booking: {
        id: booking.id,
        eventId: booking.eventId,
        userId: booking.userId,
        tickets: booking.tickets,
        totalPrice: booking.totalPriceCents / 100,
        status: booking.status,
        bookedAt: booking.bookedAt,
        cancelledAt: booking.cancelledAt,
      },
    });
  });

  return router;
}
