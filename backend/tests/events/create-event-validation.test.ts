import request from 'supertest';
import { buildTestApp, fixedClock } from '../helpers/testApp';
import { bearer, loginAsAdmin } from '../helpers/auth';
import { validEvent } from '../helpers/events';

/** Builds an app, logs in as admin, and returns a function that POSTs an event. */
async function setUp(options: Parameters<typeof buildTestApp>[0] = {}) {
  const { app, db } = buildTestApp(options);
  const { token } = await loginAsAdmin(app, db);
  const createEvent = (body: object) =>
    request(app).post('/api/events').set('Authorization', bearer(token)).send(body);
  const countEvents = () =>
    (db.prepare('SELECT COUNT(*) AS count FROM events').get() as { count: number }).count;
  return { createEvent, countEvents };
}

describe('POST /api/events: input rules', () => {
  it('cleans the input: trims text, upper-cases the code and stores the date in UTC', async () => {
    const { createEvent } = await setUp();

    const response = await createEvent({
      ...validEvent,
      code: '  rock-2030 ',
      name: '  Rock Night ',
      venue: ' City Arena  ',
      startsAt: '2030-06-02T01:00:00+05:30', // the same moment as 2030-06-01T19:30Z
    });

    expect(response.status).toBe(201);
    expect(response.body.event).toMatchObject({
      code: 'ROCK-2030',
      name: 'Rock Night',
      venue: 'City Arena',
      startsAt: '2030-06-01T19:30:00.000Z',
    });
  });

  it.each([
    ['the code is missing', { code: undefined }, 'code'],
    ['the code contains spaces', { code: 'ROCK 2030' }, 'code'],
    ['the name is blank', { name: '   ' }, 'name'],
    ['the venue is blank', { venue: '' }, 'venue'],
    ['the category is unknown', { category: 'opera' }, 'category'],
    ['the start date is not a date', { startsAt: 'next friday' }, 'startsAt'],
    ['the price is negative', { price: -1 }, 'price'],
    ['the price has more than 2 decimal places', { price: 10.555 }, 'price'],
    ['the seats are not a whole number', { seatsAvailable: 2.5 }, 'seatsAvailable'],
    ['the seats are negative', { seatsAvailable: -1 }, 'seatsAvailable'],
  ])('returns 400 and saves nothing when %s', async (_scenario, override, invalidField) => {
    const { createEvent, countEvents } = await setUp();

    const response = await createEvent({ ...validEvent, ...override });

    expect(response.status).toBe(400);
    expect(response.body.error).toBe('Validation failed');
    expect(response.body.details).toEqual(
      expect.arrayContaining([{ field: invalidField, message: expect.any(String) }]),
    );
    expect(countEvents()).toBe(0);
  });

  it('returns 400 when the event would start in the past', async () => {
    const { createEvent, countEvents } = await setUp({ now: fixedClock('2030-01-01T00:00:00.000Z') });

    const response = await createEvent({ ...validEvent, startsAt: '2029-12-31T20:00:00.000Z' });

    expect(response.status).toBe(400);
    expect(response.body.details).toEqual([
      { field: 'startsAt', message: 'Event must start in the future' },
    ]);
    expect(countEvents()).toBe(0);
  });
});

describe('POST /api/events: unique event code', () => {
  it('returns 409 when another event already uses the code', async () => {
    const { createEvent, countEvents } = await setUp();
    await createEvent(validEvent);

    const response = await createEvent({ ...validEvent, name: 'Another Night' });

    expect(response.status).toBe(409);
    expect(response.body).toEqual({ error: 'Event code already exists' });
    expect(countEvents()).toBe(1);
  });

  it('treats codes that differ only in letter case as the same code', async () => {
    const { createEvent } = await setUp();
    await createEvent(validEvent);

    const response = await createEvent({ ...validEvent, code: 'rock-2030' });

    expect(response.status).toBe(409);
  });
});
