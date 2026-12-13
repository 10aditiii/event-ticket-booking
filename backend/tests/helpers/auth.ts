import request from 'supertest';
import type { Express } from 'express';
import type { DB } from '../../src/db/database';
import { UserRepository } from '../../src/users/user.repository';
import { seedAdmin } from '../../src/auth/admin-seeder';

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

/** Credentials of the admin created by loginAsAdmin. */
export const testAdmin = {
  name: 'Site Admin',
  email: 'admin@example.com',
  password: 'admin-pass-123',
};

/**
 * Creates an admin directly in the database (the same way `npm run seed:admin`
 * does), logs in through the API and returns the admin's token.
 */
export async function loginAsAdmin(app: Express, db: DB) {
  await seedAdmin(new UserRepository(db), testAdmin);
  const response = await request(app)
    .post('/api/auth/login')
    .send({ email: testAdmin.email, password: testAdmin.password });
  return { token: response.body.token as string, userId: response.body.user.id as number };
}

/** Builds the Authorization header value for a token. */
export function bearer(token: string): string {
  return `Bearer ${token}`;
}
