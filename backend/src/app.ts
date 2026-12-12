import express, { Express } from 'express';

/**
 * Builds and configures the Express application.
 *
 * We export a *factory function* instead of a ready-made app so that
 * every test can create its own fresh, isolated instance. Later this
 * function will receive dependencies (like the database) as arguments.
 */
export function createApp(): Express {
  const app = express();

  // Simple liveness check: lets us (and deployment platforms) confirm the API is up.
  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok' });
  });

  return app;
}