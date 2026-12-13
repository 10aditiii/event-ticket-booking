import request from 'supertest';
import bcrypt from 'bcryptjs';
import { buildTestApp } from '../helpers/testApp';

const validUser = {
  name: 'Test User',
  email: 'test.user@example.com',
  password: 'secret123',
};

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
});