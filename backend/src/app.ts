import express, { Express } from 'express';
import { createTransaction, type DB } from './db/database';
import { UserRepository } from './users/user.repository';
import { AuthService } from './auth/auth.service';
import { TokenService } from './auth/token.service';
import { createAuthRouter } from './auth/auth.routes';
import { errorHandler } from './middleware/error-handler';
import { createAuthenticate } from './middleware/authenticate';
import { EventRepository } from './events/event.repository';
import { EventService } from './events/event.service';
import { createEventRouter } from './events/event.routes';
import { BookingRepository } from './bookings/booking.repository';
import { BookingService } from './bookings/booking.service';
import { createBookingRouter } from './bookings/booking.routes';

/** Everything the app needs from the outside world. */
export interface AppDependencies {
  db: DB;
  /** Secret used to sign and verify JWTs. Must be long and random in production. */
  jwtSecret: string;
  /** Clock used for time-based rules. Tests pass a fixed clock; defaults to the real time. */
  now?: () => Date;
}

/**
 * Builds the Express application.
 * This is the "composition root": the one place where we create every
 * repository and service and wire them together (manual dependency injection).
 */
export function createApp({ db, jwtSecret, now = () => new Date() }: AppDependencies): Express {
  // Data access → business logic
  const userRepository = new UserRepository(db);
  const tokenService = new TokenService(jwtSecret);
  const authService = new AuthService(userRepository, tokenService);
  const eventRepository = new EventRepository(db);
  const eventService = new EventService(eventRepository, now);
  const bookingService = new BookingService(
    new BookingRepository(db),
    eventRepository,
    eventService,
    createTransaction(db),
    now,
  );

  // Reusable middleware: put it in front of any route that needs a logged-in user.
  const authenticate = createAuthenticate(authService);

  const app = express();
  app.use(express.json()); // parse JSON request bodies into req.body

  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok' });
  });

  app.use('/api/auth', createAuthRouter(authService, authenticate));
  // Bookings first: its /api/events/:id/book route must be found before the events router.
  app.use('/api', createBookingRouter(bookingService, authenticate));
  app.use('/api/events', createEventRouter(eventService, authenticate));

  // Any /api request that no router answered.
  app.use('/api', (_req, res) => {
    res.status(404).json({ error: 'Route not found' });
  });

  // Must be registered LAST so it can catch errors from every route above.
  app.use(errorHandler);

  return app;
}
