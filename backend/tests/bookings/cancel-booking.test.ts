import request from 'supertest';
import { buildTestApp } from '../helpers/testApp';
import { bearer, loginAsAdmin, registerAndLogin } from '../helpers/auth';
import { createEvent } from '../helpers/events';
import { bookTickets } from '../helpers/bookings';

/** One event (starts 2030-06-01, 10 seats) and a user who has booked 3 tickets for it. */
async function setUp() {
  let now = new Date('2030-01-01T12:00:00.000Z');
  const { app, db } = buildTestApp({ now: () => now });
  const { token: adminToken } = await loginAsAdmin(app, db);
  const event = await createEvent(app, adminToken, {
    seatsAvailable: 10,
    startsAt: '2030-06-01T19:30:00.000Z',
  });
  const { token } = await registerAndLogin(app);
  const booking = (await bookTickets(app, token, event.id, 3)).body.booking;

  const cancel = (bookingId: number | string = booking.id, authToken = token) =>
    request(app)
      .post(`/api/bookings/${bookingId}/cancel`)
      .set('Authorization', bearer(authToken));
  const seatsLeft = async () => {
    const list = await request(app).get('/api/events').set('Authorization', bearer(token));
    return list.body.events[0]?.seatsAvailable as number;
  };
  const setNow = (iso: string) => {
    now = new Date(iso);
  };
  return { app, adminToken, event, booking, cancel, seatsLeft, setNow };
}

describe('POST /api/bookings/:id/cancel', () => {
  it('cancels the booking and records when it was cancelled', async () => {
    const { booking, cancel, setNow } = await setUp();
    setNow('2030-01-05T09:00:00.000Z');

    const response = await cancel();

    expect(response.status).toBe(200);
    expect(response.body).toEqual({
      booking: { ...booking, status: 'cancelled', cancelledAt: '2030-01-05T09:00:00.000Z' },
    });
  });

  it('returns the tickets to the seats available', async () => {
    const { cancel, seatsLeft } = await setUp();
    expect(await seatsLeft()).toBe(7);

    await cancel();

    expect(await seatsLeft()).toBe(10);
  });

  it('refuses to cancel the same booking twice, and does not return the seats twice', async () => {
    const { cancel, seatsLeft } = await setUp();
    await cancel();

    const response = await cancel();

    expect(response.status).toBe(409);
    expect(response.body).toEqual({ error: 'Booking is already cancelled' });
    expect(await seatsLeft()).toBe(10);
  });

  it("returns 403 when someone tries to cancel another user's booking", async () => {
    const { app, booking, cancel, seatsLeft } = await setUp();
    const { token: otherToken } = await registerAndLogin(app, {
      name: 'Other User', email: 'other@example.com', password: 'secret123',
    });

    const response = await cancel(booking.id, otherToken);

    expect(response.status).toBe(403);
    expect(response.body).toEqual({ error: 'You can only cancel your own bookings' });
    expect(await seatsLeft()).toBe(7);
  });

  it('applies to admins too: only the person who booked can cancel', async () => {
    const { adminToken, booking, cancel } = await setUp();

    const response = await cancel(booking.id, adminToken);

    expect(response.status).toBe(403);
  });

  it('returns 409 once the event has started', async () => {
    const { cancel, setNow } = await setUp();
    setNow('2030-06-01T19:30:00.000Z');

    const response = await cancel();

    expect(response.status).toBe(409);
    expect(response.body).toEqual({ error: 'Event has already started' });
  });

  it('returns 404 for an unknown booking and 400 for an invalid id', async () => {
    const { cancel } = await setUp();

    expect((await cancel(9999)).status).toBe(404);
    expect((await cancel(9999)).body).toEqual({ error: 'Booking not found' });
    expect((await cancel('abc')).status).toBe(400);
  });

  it('returns 401 without a token', async () => {
    const { app, booking } = await setUp();

    const response = await request(app).post(`/api/bookings/${booking.id}/cancel`);

    expect(response.status).toBe(401);
  });
});
