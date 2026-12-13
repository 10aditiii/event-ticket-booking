import request from 'supertest';
import { buildTestApp, fixedClock } from '../helpers/testApp';
import { bearer, loginAsAdmin, registerAndLogin } from '../helpers/auth';
import { createEvent } from '../helpers/events';

const NOW = '2030-01-01T12:00:00.000Z';

/** App + admin token + one existing event (ROCK-2030). */
async function setUp() {
  const { app, db } = buildTestApp({ now: fixedClock(NOW) });
  const { token } = await loginAsAdmin(app, db);
  const event = await createEvent(app, token);
  const updateEvent = (id: number | string, body: object, authToken = token) =>
    request(app).put(`/api/events/${id}`).set('Authorization', bearer(authToken)).send(body);
  return { app, token, event, updateEvent };
}

describe('PUT /api/events/:id', () => {
  it('updates only the fields that are sent and returns the updated event', async () => {
    const { event, updateEvent } = await setUp();

    const response = await updateEvent(event.id, { name: 'Rock Night (Extended)', price: 650 });

    expect(response.status).toBe(200);
    expect(response.body).toEqual({
      event: { ...event, name: 'Rock Night (Extended)', price: 650 },
    });
  });

  it('saves the change so it shows up in the event list', async () => {
    const { app, token, event, updateEvent } = await setUp();

    await updateEvent(event.id, { venue: 'Open Air Stadium' });

    const list = await request(app).get('/api/events').set('Authorization', bearer(token));
    expect(list.body.events[0].venue).toBe('Open Air Stadium');
  });

  it('ignores seatsAvailable: seats only change through add-seats and bookings', async () => {
    const { event, updateEvent } = await setUp();

    const response = await updateEvent(event.id, { name: 'Renamed', seatsAvailable: 5 });

    expect(response.status).toBe(200);
    expect(response.body.event.seatsAvailable).toBe(event.seatsAvailable);
  });

  it('allows an event to keep its own code', async () => {
    const { event, updateEvent } = await setUp();

    const response = await updateEvent(event.id, { code: event.code, name: 'Same Code' });

    expect(response.status).toBe(200);
  });

  it("returns 409 when changing the code to another event's code", async () => {
    const { app, token, event, updateEvent } = await setUp();
    await createEvent(app, token, { code: 'JAZZ-2030' });

    const response = await updateEvent(event.id, { code: 'jazz-2030' });

    expect(response.status).toBe(409);
    expect(response.body).toEqual({ error: 'Event code already exists' });
  });

  it('returns 400 when moving the event into the past', async () => {
    const { event, updateEvent } = await setUp();

    const response = await updateEvent(event.id, { startsAt: '2029-12-31T10:00:00.000Z' });

    expect(response.status).toBe(400);
    expect(response.body.details).toEqual([
      { field: 'startsAt', message: 'Event must start in the future' },
    ]);
  });

  it.each([
    ['the body has no fields to update', {}],
    ['a field is invalid', { price: -5 }],
  ])('returns 400 when %s', async (_scenario, body) => {
    const { event, updateEvent } = await setUp();

    const response = await updateEvent(event.id, body);

    expect(response.status).toBe(400);
    expect(response.body.error).toBe('Validation failed');
  });

  it('returns 404 when the event does not exist', async () => {
    const { updateEvent } = await setUp();

    const response = await updateEvent(9999, { name: 'Ghost' });

    expect(response.status).toBe(404);
    expect(response.body).toEqual({ error: 'Event not found' });
  });

  it('returns 400 when the id is not a positive whole number', async () => {
    const { updateEvent } = await setUp();

    const response = await updateEvent('abc', { name: 'Whatever' });

    expect(response.status).toBe(400);
    expect(response.body.details).toEqual([
      { field: 'id', message: 'Id must be a positive whole number' },
    ]);
  });

  it('returns 403 for a user who is not an admin', async () => {
    const { app, event, updateEvent } = await setUp();
    const { token: userToken } = await registerAndLogin(app);

    const response = await updateEvent(event.id, { name: 'Hijacked' }, userToken);

    expect(response.status).toBe(403);
  });
});
