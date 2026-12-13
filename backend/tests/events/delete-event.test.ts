import request from 'supertest';
import { buildTestApp, fixedClock } from '../helpers/testApp';
import { bearer, loginAsAdmin, registerAndLogin } from '../helpers/auth';
import { createEvent } from '../helpers/events';

const NOW = '2030-01-01T12:00:00.000Z';

async function setUp() {
  const { app, db } = buildTestApp({ now: fixedClock(NOW) });
  const { token } = await loginAsAdmin(app, db);
  const event = await createEvent(app, token);
  const deleteEvent = (id: number | string, authToken = token) =>
    request(app).delete(`/api/events/${id}`).set('Authorization', bearer(authToken));
  return { app, db, token, event, deleteEvent };
}

describe('DELETE /api/events/:id', () => {
  it('lets an admin delete an event: 204 with no body, and it disappears from the list', async () => {
    const { app, token, event, deleteEvent } = await setUp();

    const response = await deleteEvent(event.id);

    expect(response.status).toBe(204);
    expect(response.body).toEqual({});
    const list = await request(app).get('/api/events').set('Authorization', bearer(token));
    expect(list.body.events).toEqual([]);
  });

  it("also removes the event's bookings", async () => {
    const { db, event, deleteEvent } = await setUp();
    const user = db.prepare("SELECT id FROM users WHERE role = 'admin'").get() as { id: number };
    db.prepare(
      'INSERT INTO bookings (user_id, event_id, tickets, total_price_cents) VALUES (?, ?, 2, 99998)',
    ).run(user.id, event.id);

    await deleteEvent(event.id);

    const count = db.prepare('SELECT COUNT(*) AS count FROM bookings').get() as { count: number };
    expect(count.count).toBe(0);
  });

  it('returns 404 when the event does not exist', async () => {
    const { deleteEvent } = await setUp();

    const response = await deleteEvent(9999);

    expect(response.status).toBe(404);
    expect(response.body).toEqual({ error: 'Event not found' });
  });

  it('returns 400 when the id is not a positive whole number', async () => {
    const { deleteEvent } = await setUp();

    const response = await deleteEvent('0');

    expect(response.status).toBe(400);
  });

  it('returns 403 for a user who is not an admin, and keeps the event', async () => {
    const { app, db, event, deleteEvent } = await setUp();
    const { token: userToken } = await registerAndLogin(app);

    const response = await deleteEvent(event.id, userToken);

    expect(response.status).toBe(403);
    const count = db.prepare('SELECT COUNT(*) AS count FROM events').get() as { count: number };
    expect(count.count).toBe(1);
  });
});
