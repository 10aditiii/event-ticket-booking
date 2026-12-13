import request from 'supertest';
import { buildTestApp, fixedClock } from '../helpers/testApp';
import { bearer, loginAsAdmin, registerAndLogin } from '../helpers/auth';
import { createEvent } from '../helpers/events';
import { bookTickets } from '../helpers/bookings';

const NOW = '2030-01-01T12:00:00.000Z';

describe('GET /api/bookings/me', () => {
  it("returns only the logged-in user's bookings, newest first, with event details", async () => {
    let now = new Date(NOW);
    const { app, db } = buildTestApp({ now: () => now });
    const { token: adminToken } = await loginAsAdmin(app, db);
    const rock = await createEvent(app, adminToken, { code: 'ROCK', name: 'Rock Night', price: 100 });
    const jazz = await createEvent(app, adminToken, { code: 'JAZZ', name: 'Jazz Evening', price: 50 });
    const { token } = await registerAndLogin(app);
    const { token: otherToken } = await registerAndLogin(app, {
      name: 'Other User', email: 'other@example.com', password: 'secret123',
    });

    await bookTickets(app, token, rock.id, 2);
    now = new Date('2030-01-02T12:00:00.000Z');
    await bookTickets(app, token, jazz.id, 1);
    await bookTickets(app, otherToken, rock.id, 5);

    const response = await request(app).get('/api/bookings/me').set('Authorization', bearer(token));

    expect(response.status).toBe(200);
    expect(response.body.bookings).toEqual([
      expect.objectContaining({
        eventId: jazz.id, tickets: 1, totalPrice: 50, status: 'confirmed',
        bookedAt: '2030-01-02T12:00:00.000Z',
        event: {
          id: jazz.id, code: 'JAZZ', name: 'Jazz Evening', venue: 'City Arena',
          category: 'concert', startsAt: jazz.startsAt,
        },
      }),
      expect.objectContaining({ eventId: rock.id, tickets: 2, totalPrice: 200 }),
    ]);
  });

  it('returns an empty list when the user has no bookings', async () => {
    const { app } = buildTestApp({ now: fixedClock(NOW) });
    const { token } = await registerAndLogin(app);

    const response = await request(app).get('/api/bookings/me').set('Authorization', bearer(token));

    expect(response.status).toBe(200);
    expect(response.body).toEqual({ bookings: [] });
  });

  it('returns 401 without a token', async () => {
    const { app } = buildTestApp();

    const response = await request(app).get('/api/bookings/me');

    expect(response.status).toBe(401);
  });
});
