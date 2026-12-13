import request from 'supertest';
import jwt from 'jsonwebtoken';
import type { Express } from 'express';
import { buildTestApp, TEST_JWT_SECRET } from '../helpers/testApp';

const credentials = {
  email: 'test.user@example.com',
  password: 'secret123',
};

/** Registers the standard test user through the real API. */
async function registerTestUser(app: Express) {
  const response = await request(app)
    .post('/api/auth/register')
    .send({ name: 'Test User', ...credentials });
  return response.body.user as { id: number };
}

describe('POST /api/auth/login', () => {
  it('returns 200 with a token and the user (without password data)', async () => {
    const { app } = buildTestApp();
    await registerTestUser(app);

    const response = await request(app).post('/api/auth/login').send(credentials);

    expect(response.status).toBe(200);
    expect(response.body).toEqual({
      token: expect.any(String),
      user: {
        id: expect.any(Number),
        name: 'Test User',
        email: 'test.user@example.com',
        role: 'user',
      },
    });
  });

  it('issues a JWT signed with the app secret, identifying the user and expiring in 24 hours', async () => {
    const { app } = buildTestApp();
    const user = await registerTestUser(app);

    const response = await request(app).post('/api/auth/login').send(credentials);

    // jwt.verify throws if the signature does not match TEST_JWT_SECRET.
    const payload = jwt.verify(response.body.token, TEST_JWT_SECRET) as jwt.JwtPayload;
    expect(payload.sub).toBe(String(user.id));
    expect(payload.exp! - payload.iat!).toBe(24 * 60 * 60);
  });

  it('accepts the email in any letter case and with surrounding spaces', async () => {
    const { app } = buildTestApp();
    await registerTestUser(app);

    const response = await request(app)
      .post('/api/auth/login')
      .send({ ...credentials, email: '  TEST.User@Example.com ' });

    expect(response.status).toBe(200);
  });

  it('returns 401 when the password is wrong', async () => {
    const { app } = buildTestApp();
    await registerTestUser(app);

    const response = await request(app)
      .post('/api/auth/login')
      .send({ ...credentials, password: 'wrong-password' });

    expect(response.status).toBe(401);
    expect(response.body).toEqual({ error: 'Invalid email or password' });
  });

  it('returns the SAME 401 when the email is not registered', async () => {
    const { app } = buildTestApp();

    const response = await request(app)
      .post('/api/auth/login')
      .send({ ...credentials, email: 'nobody@example.com' });

    expect(response.status).toBe(401);
    expect(response.body).toEqual({ error: 'Invalid email or password' });
  });

  it.each([
    ['the email is missing', { password: 'secret123' }, 'email'],
    ['the password is missing', { email: 'test.user@example.com' }, 'password'],
  ])('returns 400 when %s', async (_scenario, body, invalidField) => {
    const { app } = buildTestApp();

    const response = await request(app).post('/api/auth/login').send(body);

    expect(response.status).toBe(400);
    expect(response.body.error).toBe('Validation failed');
    expect(response.body.details).toEqual(
      expect.arrayContaining([{ field: invalidField, message: expect.any(String) }]),
    );
  });
});
