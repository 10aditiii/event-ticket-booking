import request from 'supertest';
import type { Express } from 'express';

/** The standard user most auth tests work with. */
export const testUser = {
  name: 'Test User',
  email: 'test.user@example.com',
  password: 'secret123',
};

/** Email + password only: the body POST /api/auth/login expects. */
export const testCredentials = {
  email: testUser.email,
  password: testUser.password,
};

/** Registers a user through the real API and returns the created user. */
export async function registerUser(app: Express, user = testUser) {
  const response = await request(app).post('/api/auth/register').send(user);
  return response.body.user as { id: number; name: string; email: string; role: string };
}

/** Registers the given user, logs them in, and returns their token and id. */
export async function registerAndLogin(app: Express, user = testUser) {
  await registerUser(app, user);
  const response = await request(app)
    .post('/api/auth/login')
    .send({ email: user.email, password: user.password });
  return { token: response.body.token as string, userId: response.body.user.id as number };
}
