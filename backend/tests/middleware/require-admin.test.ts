import express, { type RequestHandler } from 'express';
import request from 'supertest';
import { requireAdmin } from '../../src/middleware/require-admin';
import { errorHandler } from '../../src/middleware/error-handler';
import type { PublicUser } from '../../src/users/user.types';

/**
 * A tiny app just for this test: a fake "authenticate" step puts the given
 * user (or nobody) on the request, then requireAdmin guards the route.
 * Testing the middleware in isolation keeps the test small and focused.
 */
function buildAppWithUser(user: PublicUser | undefined) {
  const fakeAuthenticate: RequestHandler = (req, _res, next) => {
    req.user = user;
    next();
  };

  const app = express();
  app.get('/admin-only', fakeAuthenticate, requireAdmin, (_req, res) => {
    res.json({ ok: true });
  });
  app.use(errorHandler);
  return app;
}

const baseUser = { id: 1, name: 'Test User', email: 'test.user@example.com' };

describe('requireAdmin middleware', () => {
  it('lets an admin through to the route', async () => {
    const app = buildAppWithUser({ ...baseUser, role: 'admin' });

    const response = await request(app).get('/admin-only');

    expect(response.status).toBe(200);
    expect(response.body).toEqual({ ok: true });
  });

  it('returns 403 for a logged-in user who is not an admin', async () => {
    const app = buildAppWithUser({ ...baseUser, role: 'user' });

    const response = await request(app).get('/admin-only');

    expect(response.status).toBe(403);
    expect(response.body).toEqual({ error: 'Admin access required' });
  });

  it('returns 401 if no user is attached (authenticate did not run first)', async () => {
    const app = buildAppWithUser(undefined);

    const response = await request(app).get('/admin-only');

    expect(response.status).toBe(401);
    expect(response.body).toEqual({ error: 'Authentication required' });
  });
});
