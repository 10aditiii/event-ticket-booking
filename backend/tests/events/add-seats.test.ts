import request from 'supertest';
import { buildTestApp, fixedClock } from '../helpers/testApp';
import { bearer, loginAsAdmin, registerAndLogin } from '../helpers/auth';
import { createEvent, insertEvent } from '../helpers/events';

const NOW = '2030-01-01T12:00:00.000Z';

async function setUp() {
  const { app, db } = buildTestApp({ now: fixedClock(NOW) });
  const { token } = await loginAsAdmin(app, db);
  const event = await createEvent(app, token, { seatsAvailable: 10 });
  const addSeats = (body: object, id: number | string = event.id, authToken = token) =>
    request(app)
      .post(`/api/events/${id}/add-seats`)
      .set('Authorization', bearer(authToken))
      .send(body);
  return { app, db, token, event, addSeats };
}

describe('POST /api/events/:id/add-seats', () => {
  it('adds seats for an admin and returns the updated event', async () => {
    const { event, addSeats } = await setUp();

    const response = await addSeats({ seats: 50 });

    expect(response.status).toBe(200);
    expect(response.body).toEqual({ event: { ...event, seatsAvailable: 60 } });
  });

  it('adds on top of what is left, so it also re-opens a sold-out event', async () => {
    const { app, token, event, addSeats } = await setUp();
    await request(app)
      .post(`/api/events/${event.id}/book`)
      .set('Authorization', bearer(token))
      .send({ tickets: 10 });

    const response = await addSeats({ seats: 5 });

    expect(response.body.event.seatsAvailable).toBe(5);
  });

  it.each([
    ['seats is missing', {}],
    ['seats is zero', { seats: 0 }],
    ['seats is negative', { seats: -5 }],
    ['seats is not a whole number', { seats: 2.5 }],
    ['seats is text', { seats: '10' }],
  ])('returns 400 when %s', async (_scenario, body) => {
    const { addSeats } = await setUp();

    const response = await addSeats(body);

    expect(response.status).toBe(400);
    expect(response.body.details[0].field).toBe('seats');
  });

  it('returns 409 for an event that has already started', async () => {
    const { db, addSeats } = await setUp();
    const past = insertEvent(db, { startsAt: '2029-12-01T10:00:00.000Z' });

    const response = await addSeats({ seats: 5 }, past.id);

    expect(response.status).toBe(409);
    expect(response.body).toEqual({ error: 'Event has already started' });
  });

  it('returns 404 for an unknown event', async () => {
    const { addSeats } = await setUp();

    const response = await addSeats({ seats: 5 }, 9999);

    expect(response.status).toBe(404);
  });

  it('returns 403 for a user who is not an admin', async () => {
    const { app, addSeats, event } = await setUp();
    const { token: userToken } = await registerAndLogin(app);

    const response = await addSeats({ seats: 5 }, event.id, userToken);

    expect(response.status).toBe(403);
  });
});
