import express, { Express } from 'express';
import type { DB } from './db/database';
import { UserRepository } from './users/user.repository';
import { AuthService } from './auth/auth.service';
import { TokenService } from './auth/token.service';
import { createAuthRouter } from './auth/auth.routes';
import { errorHandler } from './middleware/error-handler';
import { createAuthenticate } from './middleware/authenticate';
import { EventRepository } from './events/event.repository';
import { EventService } from './events/event.service';
import { createEventRouter } from './events/event.routes';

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
  const eventService = new EventService(new EventRepository(db), now);

  // Reusable middleware: put it in front of any route that needs a logged-in user.
  const authenticate = createAuthenticate(authService);

  const app = express();
  app.use(express.json()); // parse JSON request bodies into req.body

  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok' });
  });

  app.use('/api/auth', createAuthRouter(authService, authenticate));
  app.use('/api/events', createEventRouter(eventService, authenticate));

  // Must be registered LAST so it can catch errors from every route above.
  app.use(errorHandler);

  return app;
}
