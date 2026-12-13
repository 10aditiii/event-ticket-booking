import { Router, type RequestHandler } from 'express';
import type { BookingService } from './booking.service';
import { bookTicketsSchema } from './booking.schemas';
import { validate } from '../validation/validate';
import { idParamSchema } from '../validation/fields';
import { currentUser } from '../middleware/authenticate';
import { toBookingDto, toMyBookingDto } from './booking.types';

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
    const booking = bookingService.book(currentUser(req).id, eventId, tickets);
    res.status(201).json({ booking: toBookingDto(booking) });
  });

  router.get('/bookings/me', authenticate, (req, res) => {
    const bookings = bookingService.listForUser(currentUser(req).id);
    res.json({ bookings: bookings.map(toMyBookingDto) });
  });

  router.post('/bookings/:id/cancel', authenticate, (req, res) => {
    const { id } = validate(idParamSchema, req.params);
    const booking = bookingService.cancel(currentUser(req).id, id);
    res.json({ booking: toBookingDto(booking) });
  });

  return router;
}
