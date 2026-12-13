import request from 'supertest';
import { buildTestApp, fixedClock } from '../helpers/testApp';
import { bearer, loginAsAdmin, registerAndLogin } from '../helpers/auth';
import { createEvent, insertEvent } from '../helpers/events';
import { countRows } from '../helpers/db';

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

describe('POST /api/events/:id/book: ticket count rules', () => {
  it.each([
    ['tickets is missing', {}],
    ['tickets is zero', { tickets: 0 }],
    ['tickets is negative', { tickets: -1 }],
    ['tickets is not a whole number', { tickets: 2.5 }],
    ['tickets is text', { tickets: '2' }],
  ])('returns 400 and changes nothing when %s', async (_scenario, body) => {
    const { db, book, seatsLeft } = await setUp();

    const response = await book(body);

    expect(response.status).toBe(400);
    expect(response.body.details[0].field).toBe('tickets');
    expect(await seatsLeft()).toBe(100);
    expect(countRows(db, 'bookings')).toBe(0);
  });

  it('returns 409 and changes nothing when asking for more tickets than seats available', async () => {
    const { db, book, seatsLeft } = await setUp();

    const response = await book({ tickets: 101 });

    expect(response.status).toBe(409);
    expect(response.body).toEqual({ error: 'Only 100 seats left' });
    expect(await seatsLeft()).toBe(100);
    expect(countRows(db, 'bookings')).toBe(0);
  });

  it('allows booking exactly the seats that are left', async () => {
    const { book, seatsLeft } = await setUp();

    const response = await book({ tickets: 100 });

    expect(response.status).toBe(201);
    expect(await seatsLeft()).toBe(0);
  });

  it('says the event is sold out when no seats are left', async () => {
    const { book } = await setUp();
    await book({ tickets: 100 });

    const response = await book({ tickets: 1 });

    expect(response.status).toBe(409);
    expect(response.body).toEqual({ error: 'Event is sold out' });
  });
});

describe('POST /api/events/:id/book: event rules', () => {
  it('returns 409 for an event that has already started, and saves nothing', async () => {
    const { db, book } = await setUp();
    const pastEvent = insertEvent(db, { code: 'YESTERDAY', startsAt: '2029-12-31T20:00:00.000Z' });

    const response = await book({ tickets: 1 }, pastEvent.id);

    expect(response.status).toBe(409);
    expect(response.body).toEqual({ error: 'Event has already started' });
    expect(countRows(db, 'bookings')).toBe(0);
  });

  it('treats an event starting at this exact moment as started', async () => {
    const { db, book } = await setUp();
    const startingNow = insertEvent(db, { code: 'RIGHT-NOW', startsAt: NOW });

    const response = await book({ tickets: 1 }, startingNow.id);

    expect(response.status).toBe(409);
  });

  it('returns 404 when the event does not exist', async () => {
    const { book } = await setUp();

    const response = await book({ tickets: 1 }, 9999);

    expect(response.status).toBe(404);
    expect(response.body).toEqual({ error: 'Event not found' });
  });

  it('returns 400 when the event id is not a positive whole number', async () => {
    const { book } = await setUp();

    const response = await book({ tickets: 1 }, 'abc');

    expect(response.status).toBe(400);
  });

  it('returns 401 without a token', async () => {
    const { app, event } = await setUp();

    const response = await request(app).post(`/api/events/${event.id}/book`).send({ tickets: 1 });

    expect(response.status).toBe(401);
  });
});
