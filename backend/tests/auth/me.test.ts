import request from 'supertest';
import jwt from 'jsonwebtoken';
import type { Express } from 'express';
import { buildTestApp, TEST_JWT_SECRET } from '../helpers/testApp';

const credentials = {
  email: 'test.user@example.com',
  password: 'secret123',
};

/** Registers and logs in the standard test user; returns their token and id. */
async function registerAndLogin(app: Express) {
  await request(app).post('/api/auth/register').send({ name: 'Test User', ...credentials });
  const response = await request(app).post('/api/auth/login').send(credentials);
  return { token: response.body.token as string, userId: response.body.user.id as number };
}

describe('GET /api/auth/me (protected by the authenticate middleware)', () => {
  it('returns the logged-in user when given a valid Bearer token', async () => {
    const { app } = buildTestApp();
    const { token } = await registerAndLogin(app);

    const response = await request(app).get('/api/auth/me').set('Authorization', `Bearer ${token}`);

    expect(response.status).toBe(200);
    expect(response.body).toEqual({
      user: {
        id: expect.any(Number),
        name: 'Test User',
        email: 'test.user@example.com',
        role: 'user',
      },
    });
  });

  it('returns 401 when there is no Authorization header', async () => {
    const { app } = buildTestApp();

    const response = await request(app).get('/api/auth/me');

    expect(response.status).toBe(401);
    expect(response.body).toEqual({ error: 'Authentication required' });
  });

  it('returns 401 when the Authorization header does not use the Bearer scheme', async () => {
    const { app } = buildTestApp();
    const { token } = await registerAndLogin(app);

    const response = await request(app).get('/api/auth/me').set('Authorization', `Basic ${token}`);

    expect(response.status).toBe(401);
    expect(response.body).toEqual({ error: 'Authentication required' });
  });

  it.each([
    ['is not a JWT at all', () => 'not-a-real-token'],
    ['was signed with a different secret', () => jwt.sign({}, 'some-other-secret', { subject: '1' })],
    [
      'has expired',
      () =>
        jwt.sign({ exp: Math.floor(Date.now() / 1000) - 60 }, TEST_JWT_SECRET, { subject: '1' }),
    ],
  ])('returns 401 when the token %s', async (_scenario, makeToken) => {
    const { app } = buildTestApp();
    await registerAndLogin(app); // user 1 exists, so only the token itself is the problem

    const response = await request(app)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${makeToken()}`);

    expect(response.status).toBe(401);
    expect(response.body).toEqual({ error: 'Invalid or expired token' });
  });

  it('returns 401 when the token is valid but the user no longer exists', async () => {
    const { app, db } = buildTestApp();
    const { token, userId } = await registerAndLogin(app);
    db.prepare('DELETE FROM users WHERE id = ?').run(userId);

    const response = await request(app).get('/api/auth/me').set('Authorization', `Bearer ${token}`);

    expect(response.status).toBe(401);
    expect(response.body).toEqual({ error: 'Invalid or expired token' });
  });
});
