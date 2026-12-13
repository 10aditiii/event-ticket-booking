import request from 'supertest';
import { buildTestApp, fixedClock } from '../helpers/testApp';
import { bearer, loginAsAdmin, registerAndLogin } from '../helpers/auth';
import { createEvent } from '../helpers/events';

const NOW = '2030-01-01T12:00:00.000Z';

/** An app with one event (price 499.99, 100 seats), an admin and a normal user. */
async function setUp() {
  const { app, db } = buildTestApp({ now: fixedClock(NOW) });
  const { token: adminToken } = await loginAsAdmin(app, db);
  const event = await createEvent(app, adminToken, { price: 499.99, seatsAvailable: 100 });
  const { token: userToken, userId } = await registerAndLogin(app);
  const book = (body: object, eventId: number | string = event.id) =>
    request(app)
      .post(`/api/events/${eventId}/book`)
      .set('Authorization', bearer(userToken))
      .send(body);
  const seatsLeft = async () => {
    const list = await request(app).get('/api/events').set('Authorization', bearer(userToken));
    return list.body.events[0].seatsAvailable as number;
  };
  return { app, db, adminToken, userToken, userId, event, book, seatsLeft };
}

describe('POST /api/events/:id/book: successful booking', () => {
  it('returns 201 with the confirmed booking', async () => {
    const { event, userId, book } = await setUp();

    const response = await book({ tickets: 2 });

    expect(response.status).toBe(201);
    expect(response.body).toEqual({
      booking: {
        id: expect.any(Number),
        eventId: event.id,
        userId,
        tickets: 2,
        totalPrice: 999.98,
        status: 'confirmed',
        bookedAt: NOW,
        cancelledAt: null,
      },
    });
  });

  it('reduces the seats available by the number of tickets', async () => {
    const { book, seatsLeft } = await setUp();

    await book({ tickets: 2 });
    await book({ tickets: 3 });

    expect(await seatsLeft()).toBe(95);
  });

  it('stores the booking with user, event, tickets, total in cents, time and status', async () => {
    const { db, event, userId, book } = await setUp();

    await book({ tickets: 2 });

    const row = db.prepare('SELECT * FROM bookings').get();
    expect(row).toEqual({
      id: expect.any(Number),
      user_id: userId,
      event_id: event.id,
      tickets: 2,
      total_price_cents: 99998,
      status: 'confirmed',
      booked_at: NOW,
      cancelled_at: null,
    });
  });

  it('keeps the price paid even if the event price changes later', async () => {
    const { app, db, adminToken, event, book } = await setUp();
    await book({ tickets: 2 });

    await request(app)
      .put(`/api/events/${event.id}`)
      .set('Authorization', bearer(adminToken))
      .send({ price: 999 });

    const row = db.prepare('SELECT total_price_cents FROM bookings').get() as {
      total_price_cents: number;
    };
    expect(row.total_price_cents).toBe(99998);
  });

  it('lets the same user book the same event more than once', async () => {
    const { book } = await setUp();

    expect((await book({ tickets: 1 })).status).toBe(201);
    expect((await book({ tickets: 1 })).status).toBe(201);
  });
});
