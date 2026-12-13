import request from 'supertest';
import bcrypt from 'bcryptjs';
import { createDatabase, type DB } from '../../src/db/database';
import { UserRepository } from '../../src/users/user.repository';
import { seedAdmin } from '../../src/auth/admin-seeder';
import { ValidationError } from '../../src/errors/app-error';
import { buildTestApp } from '../helpers/testApp';
import { registerUser } from '../helpers/auth';

const adminInput = {
  name: 'Site Admin',
  email: 'admin@example.com',
  password: 'admin-pass-123',
};

describe('seedAdmin', () => {
  let db: DB;
  let users: UserRepository;

  beforeEach(() => {
    db = createDatabase(':memory:');
    users = new UserRepository(db);
  });

  afterEach(() => {
    db.close();
  });

  it('creates an admin with a hashed password when the email is new', async () => {
    const result = await seedAdmin(users, adminInput);

    expect(result.status).toBe('created');
    expect(result.user).toEqual({
      id: expect.any(Number),
      name: 'Site Admin',
      email: 'admin@example.com',
      role: 'admin',
    });
    const stored = users.findByEmail('admin@example.com')!;
    expect(stored.passwordHash).not.toBe(adminInput.password);
    expect(await bcrypt.compare(adminInput.password, stored.passwordHash)).toBe(true);
  });

  it('promotes an existing normal user to admin and keeps their password', async () => {
    const passwordHash = await bcrypt.hash('original-pass-1', 10);
    users.create({ name: 'Normal User', email: 'admin@example.com', passwordHash });

    const result = await seedAdmin(users, adminInput);

    expect(result.status).toBe('promoted');
    expect(result.user.role).toBe('admin');
    const stored = users.findByEmail('admin@example.com')!;
    expect(await bcrypt.compare('original-pass-1', stored.passwordHash)).toBe(true);
  });

  it('does nothing when the user is already an admin (safe to run twice)', async () => {
    await seedAdmin(users, adminInput);

    const result = await seedAdmin(users, adminInput);

    expect(result.status).toBe('unchanged');
    const count = db.prepare('SELECT COUNT(*) AS count FROM users').get() as { count: number };
    expect(count.count).toBe(1);
  });

  it('trims and lowercases the email, like registration does', async () => {
    const result = await seedAdmin(users, { ...adminInput, email: '  ADMIN@Example.com ' });

    expect(result.user.email).toBe('admin@example.com');
  });

  it('rejects invalid details with a ValidationError and creates nothing', async () => {
    await expect(seedAdmin(users, { ...adminInput, password: 'short' })).rejects.toBeInstanceOf(
      ValidationError,
    );
    expect(users.findByEmail('admin@example.com')).toBeUndefined();
  });
});

describe('a seeded admin', () => {
  it('can log in through the API and is reported as an admin', async () => {
    const { app, db } = buildTestApp();
    await registerUser(app); // an ordinary user also exists
    await seedAdmin(new UserRepository(db), adminInput);

    const response = await request(app)
      .post('/api/auth/login')
      .send({ email: adminInput.email, password: adminInput.password });

    expect(response.status).toBe(200);
    expect(response.body.user.role).toBe('admin');
  });
});
