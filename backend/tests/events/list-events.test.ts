import request from 'supertest';
import { buildTestApp, fixedClock } from '../helpers/testApp';
import { bearer, loginAsAdmin, registerAndLogin } from '../helpers/auth';
import { createEvent, insertEvent } from '../helpers/events';

const NOW = '2030-01-01T12:00:00.000Z';

describe('GET /api/events', () => {
  it('returns only upcoming events, soonest first, to any logged-in user', async () => {
    const { app, db } = buildTestApp({ now: fixedClock(NOW) });
    const { token: adminToken } = await loginAsAdmin(app, db);
    await createEvent(app, adminToken, { code: 'MARCH', startsAt: '2030-03-01T18:00:00.000Z' });
    await createEvent(app, adminToken, { code: 'FEB', startsAt: '2030-02-01T18:00:00.000Z' });
    insertEvent(db, { code: 'LAST-YEAR', startsAt: '2029-06-01T18:00:00.000Z' });
    const { token: userToken } = await registerAndLogin(app);

    const response = await request(app).get('/api/events').set('Authorization', bearer(userToken));

    expect(response.status).toBe(200);
    expect(response.body.events.map((event: { code: string }) => event.code)).toEqual([
      'FEB',
      'MARCH',
    ]);
  });

  it('returns events in the API shape (price in currency units, not cents)', async () => {
    const { app, db } = buildTestApp({ now: fixedClock(NOW) });
    const { token } = await loginAsAdmin(app, db);
    const created = await createEvent(app, token, { price: 250.5 });

    const response = await request(app).get('/api/events').set('Authorization', bearer(token));

    expect(response.body.events).toEqual([created]);
    expect(response.body.events[0].price).toBe(250.5);
  });

  it('still lists sold-out events (the frontend disables booking for them)', async () => {
    const { app, db } = buildTestApp({ now: fixedClock(NOW) });
    const { token } = await loginAsAdmin(app, db);
    await createEvent(app, token, { seatsAvailable: 0 });

    const response = await request(app).get('/api/events').set('Authorization', bearer(token));

    expect(response.body.events).toHaveLength(1);
    expect(response.body.events[0].seatsAvailable).toBe(0);
  });

  it('returns an empty list when there are no upcoming events', async () => {
    const { app } = buildTestApp({ now: fixedClock(NOW) });
    const { token } = await registerAndLogin(app);

    const response = await request(app).get('/api/events').set('Authorization', bearer(token));

    expect(response.status).toBe(200);
    expect(response.body).toEqual({ events: [] });
  });

  it('returns 401 without a token', async () => {
    const { app } = buildTestApp();

    const response = await request(app).get('/api/events');

    expect(response.status).toBe(401);
  });
});
