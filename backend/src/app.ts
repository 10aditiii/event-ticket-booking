import express, { Express } from 'express';
import type { DB } from './db/database';
import { UserRepository } from './users/user.repository';
import { AuthService } from './auth/auth.service';
import { createAuthRouter } from './auth/auth.routes';
import { errorHandler } from './middleware/error-handler';

/** Everything the app needs from the outside world. */
export interface AppDependencies {
  db: DB;
}

/**
 * Builds the Express application.
 * This is the "composition root": the one place where we create every
 * repository and service and wire them together (manual dependency injection).
 */
export function createApp({ db }: AppDependencies): Express {
  // Data access → business logic
  const userRepository = new UserRepository(db);
  const authService = new AuthService(userRepository);

  const app = express();
  app.use(express.json()); // parse JSON request bodies into req.body

  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok' });
  });

  app.use('/api/auth', createAuthRouter(authService));

  // Must be registered LAST so it can catch errors from every route above.
  app.use(errorHandler);

  return app;
}