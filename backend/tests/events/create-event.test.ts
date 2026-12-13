import request from 'supertest';
import { buildTestApp } from '../helpers/testApp';
import { bearer, loginAsAdmin, registerAndLogin } from '../helpers/auth';
import { validEvent } from '../helpers/events';

describe('POST /api/events', () => {
  it('lets an admin create an event and returns it with an id', async () => {
    const { app, db } = buildTestApp();
    const { token } = await loginAsAdmin(app, db);

    const response = await request(app)
      .post('/api/events')
      .set('Authorization', bearer(token))
      .send(validEvent);

    expect(response.status).toBe(201);
    expect(response.body).toEqual({
      event: {
        id: expect.any(Number),
        code: 'ROCK-2030',
        name: 'Rock Night',
        venue: 'City Arena',
        category: 'concert',
        startsAt: '2030-06-01T19:30:00.000Z',
        price: 499.99,
        seatsAvailable: 100,
      },
    });
  });

  it('stores the price as a whole number of cents', async () => {
    const { app, db } = buildTestApp();
    const { token } = await loginAsAdmin(app, db);

    await request(app).post('/api/events').set('Authorization', bearer(token)).send(validEvent);

    const row = db.prepare('SELECT price_cents FROM events WHERE code = ?').get('ROCK-2030') as {
      price_cents: number;
    };
    expect(row.price_cents).toBe(49999);
  });

  it('returns 401 when no token is sent', async () => {
    const { app } = buildTestApp();

    const response = await request(app).post('/api/events').send(validEvent);

    expect(response.status).toBe(401);
  });

  it('returns 403 for a logged-in user who is not an admin, and saves nothing', async () => {
    const { app, db } = buildTestApp();
    const { token } = await registerAndLogin(app);

    const response = await request(app)
      .post('/api/events')
      .set('Authorization', bearer(token))
      .send(validEvent);

    expect(response.status).toBe(403);
    expect(response.body).toEqual({ error: 'Admin access required' });
    const count = db.prepare('SELECT COUNT(*) AS count FROM events').get() as { count: number };
    expect(count.count).toBe(0);
  });
});
