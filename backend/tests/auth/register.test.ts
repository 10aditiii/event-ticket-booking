import request from 'supertest';
import bcrypt from 'bcryptjs';
import type { DB } from '../../src/db/database';
import { buildTestApp } from '../helpers/testApp';

const validUser = {
  name: 'Test User',
  email: 'test.user@example.com',
  password: 'secret123',
};

/** Counts rows in the users table, so we can prove nothing was saved. */
function countUsers(db: DB): number {
  const row = db.prepare('SELECT COUNT(*) AS count FROM users').get() as { count: number };
  return row.count;
}

describe('POST /api/auth/register', () => {
  it('creates a user and returns it without any password data', async () => {
    const { app } = buildTestApp();

    const response = await request(app).post('/api/auth/register').send(validUser);

    expect(response.status).toBe(201);
    expect(response.body).toEqual({
      user: {
        id: expect.any(Number),
        name: 'Test User',
        email: 'test.user@example.com',
        role: 'user',
      },
    });
  });

  it('stores a bcrypt hash of the password, never the plain text', async () => {
    const { app, db } = buildTestApp();

    await request(app).post('/api/auth/register').send(validUser);

    const row = db
      .prepare('SELECT password_hash FROM users WHERE email = ?')
      .get(validUser.email) as { password_hash: string };

    expect(row.password_hash).not.toBe(validUser.password);
    expect(await bcrypt.compare(validUser.password, row.password_hash)).toBe(true);
  });

  it('trims the name and email and stores the email in lowercase', async () => {
    const { app } = buildTestApp();

    const response = await request(app)
      .post('/api/auth/register')
      .send({ ...validUser, name: '  Test User  ', email: '  Test.User@Example.COM ' });

    expect(response.status).toBe(201);
    expect(response.body.user.name).toBe('Test User');
    expect(response.body.user.email).toBe('test.user@example.com');
  });

  describe('validation', () => {
    it.each([
      ['the name is missing', { ...validUser, name: undefined }, 'name'],
      ['the name is blank', { ...validUser, name: '   ' }, 'name'],
      ['the email is missing', { ...validUser, email: undefined }, 'email'],
      ['the email is not a valid address', { ...validUser, email: 'not-an-email' }, 'email'],
      ['the password is missing', { ...validUser, password: undefined }, 'password'],
      ['the password is shorter than 8 characters', { ...validUser, password: 'short' }, 'password'],
    ])('returns 400 and saves nothing when %s', async (_scenario, body, invalidField) => {
      const { app, db } = buildTestApp();

      const response = await request(app).post('/api/auth/register').send(body);

      expect(response.status).toBe(400);
      expect(response.body.error).toBe('Validation failed');
      expect(response.body.details).toEqual(
        expect.arrayContaining([
          { field: invalidField, message: expect.any(String) },
        ]),
      );
      expect(countUsers(db)).toBe(0);
    });
  });

  describe('duplicate email', () => {
    it('returns 409 when the email is already registered', async () => {
      const { app, db } = buildTestApp();
      await request(app).post('/api/auth/register').send(validUser);

      const response = await request(app).post('/api/auth/register').send(validUser);

      expect(response.status).toBe(409);
      expect(response.body).toEqual({ error: 'Email is already registered' });
      expect(countUsers(db)).toBe(1);
    });

    it('treats emails that differ only in letter case as duplicates', async () => {
      const { app } = buildTestApp();
      await request(app).post('/api/auth/register').send(validUser);

      const response = await request(app)
        .post('/api/auth/register')
        .send({ ...validUser, email: 'TEST.USER@EXAMPLE.COM' });

      expect(response.status).toBe(409);
    });
  });
});
