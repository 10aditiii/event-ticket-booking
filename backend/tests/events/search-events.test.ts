import request from 'supertest';
import type { Express } from 'express';
import { buildTestApp, fixedClock } from '../helpers/testApp';
import { bearer, loginAsAdmin } from '../helpers/auth';
import { createEvent, insertEvent } from '../helpers/events';

const NOW = '2030-01-01T12:00:00.000Z';

/**
 * Five upcoming events (listed here in date order) plus one past event
 * that must never appear in search results.
 */
async function setUpCatalogue() {
  const { app, db } = buildTestApp({ now: fixedClock(NOW) });
  const { token } = await loginAsAdmin(app, db);

  await createEvent(app, token, {
    code: 'ROCK-FEB', name: 'Rock Night', venue: 'City Arena', category: 'concert',
    startsAt: '2030-02-10T19:00:00.000Z', price: 500,
  });
  await createEvent(app, token, {
    code: 'HAMLET', name: 'Hamlet', venue: 'Royal Theatre', category: 'theatre',
    startsAt: '2030-02-20T18:30:00.000Z', price: 900,
  });
  await createEvent(app, token, {
    code: 'JAZZ-MAR', name: 'Jazz Evening', venue: 'Blue Note Club', category: 'concert',
    startsAt: '2030-03-05T20:00:00.000Z', price: 1200,
  });
  await createEvent(app, token, {
    code: 'TECH-CONF', name: 'Tech Summit 2030', venue: 'City Convention Centre', category: 'conference',
    startsAt: '2030-04-01T09:00:00.000Z', price: 3000,
  });
  await createEvent(app, token, {
    code: 'CUP-FINAL', name: 'Cup Final', venue: 'National Stadium', category: 'sports',
    startsAt: '2030-05-20T15:00:00.000Z', price: 750,
  });
  insertEvent(db, {
    code: 'ROCK-OLD', name: 'Rock Night Classic', venue: 'City Arena', category: 'concert',
    startsAt: '2029-06-01T19:00:00.000Z',
  });

  return { app, token };
}

/** Runs a search and returns just the event codes, in the order the API returned them. */
async function searchCodes(app: Express, token: string, query: Record<string, string>) {
  const response = await request(app)
    .get('/api/events/search')
    .query(query)
    .set('Authorization', bearer(token));
  expect(response.status).toBe(200);
  return response.body.events.map((event: { code: string }) => event.code);
}

describe('GET /api/events/search: text and category filters', () => {
  it('returns every upcoming event, soonest first, when no filters are given', async () => {
    const { app, token } = await setUpCatalogue();

    expect(await searchCodes(app, token, {})).toEqual([
      'ROCK-FEB', 'HAMLET', 'JAZZ-MAR', 'TECH-CONF', 'CUP-FINAL',
    ]);
  });

  it('matches part of the name, ignoring letter case, and never returns past events', async () => {
    const { app, token } = await setUpCatalogue();

    expect(await searchCodes(app, token, { name: 'rOcK' })).toEqual(['ROCK-FEB']);
  });

  it('matches part of the venue', async () => {
    const { app, token } = await setUpCatalogue();

    expect(await searchCodes(app, token, { venue: 'city' })).toEqual(['ROCK-FEB', 'TECH-CONF']);
  });

  it('filters by exact category', async () => {
    const { app, token } = await setUpCatalogue();

    expect(await searchCodes(app, token, { category: 'concert' })).toEqual(['ROCK-FEB', 'JAZZ-MAR']);
  });

  it('combines filters (all must match)', async () => {
    const { app, token } = await setUpCatalogue();

    expect(await searchCodes(app, token, { category: 'concert', venue: 'club' })).toEqual([
      'JAZZ-MAR',
    ]);
  });

  it('treats % and _ in the search text as normal characters, not wildcards', async () => {
    const { app, token } = await setUpCatalogue();

    expect(await searchCodes(app, token, { name: '%' })).toEqual([]);
    expect(await searchCodes(app, token, { name: '_' })).toEqual([]);
  });

  it('ignores empty filters, as sent by a blank form field', async () => {
    const { app, token } = await setUpCatalogue();

    expect(await searchCodes(app, token, { name: '', category: '' })).toHaveLength(5);
  });

  it('returns 400 for an unknown category', async () => {
    const { app, token } = await setUpCatalogue();

    const response = await request(app)
      .get('/api/events/search?category=opera')
      .set('Authorization', bearer(token));

    expect(response.status).toBe(400);
    expect(response.body.details[0].field).toBe('category');
  });

  it('returns 401 without a token', async () => {
    const { app } = await setUpCatalogue();

    const response = await request(app).get('/api/events/search?name=rock');

    expect(response.status).toBe(401);
  });
});

describe('GET /api/events/search: date range', () => {
  it('returns events starting on or after `from` (a date means the start of that day, UTC)', async () => {
    const { app, token } = await setUpCatalogue();

    expect(await searchCodes(app, token, { from: '2030-03-05' })).toEqual([
      'JAZZ-MAR', 'TECH-CONF', 'CUP-FINAL',
    ]);
  });

  it('returns events starting on or before `to` (a date includes that whole day, UTC)', async () => {
    const { app, token } = await setUpCatalogue();

    expect(await searchCodes(app, token, { to: '2030-02-20' })).toEqual(['ROCK-FEB', 'HAMLET']);
  });

  it('combines from and to into a range', async () => {
    const { app, token } = await setUpCatalogue();

    expect(await searchCodes(app, token, { from: '2030-02-15', to: '2030-03-31' })).toEqual([
      'HAMLET', 'JAZZ-MAR',
    ]);
  });

  it('accepts full date-times for precise ranges', async () => {
    const { app, token } = await setUpCatalogue();

    // HAMLET starts at 18:30Z on the 20th, so a range starting at 19:00Z excludes it.
    expect(
      await searchCodes(app, token, { from: '2030-02-20T19:00:00Z', to: '2030-03-05T20:00:00Z' }),
    ).toEqual(['JAZZ-MAR']);
  });

  it('returns 400 when a date cannot be understood', async () => {
    const { app, token } = await setUpCatalogue();

    const response = await request(app)
      .get('/api/events/search?from=soon')
      .set('Authorization', bearer(token));

    expect(response.status).toBe(400);
    expect(response.body.details[0].field).toBe('from');
  });

  it('returns 400 when `from` is after `to`', async () => {
    const { app, token } = await setUpCatalogue();

    const response = await request(app)
      .get('/api/events/search?from=2030-04-01&to=2030-03-01')
      .set('Authorization', bearer(token));

    expect(response.status).toBe(400);
    expect(response.body.details).toEqual([
      { field: 'to', message: '"to" must be on or after "from"' },
    ]);
  });
});

describe('GET /api/events/search: price range', () => {
  it('returns events costing at least minPrice', async () => {
    const { app, token } = await setUpCatalogue();

    expect(await searchCodes(app, token, { minPrice: '900' })).toEqual([
      'HAMLET', 'JAZZ-MAR', 'TECH-CONF',
    ]);
  });

  it('returns events costing at most maxPrice', async () => {
    const { app, token } = await setUpCatalogue();

    expect(await searchCodes(app, token, { maxPrice: '750' })).toEqual(['ROCK-FEB', 'CUP-FINAL']);
  });

  it('combines minPrice and maxPrice into a range', async () => {
    const { app, token } = await setUpCatalogue();

    expect(await searchCodes(app, token, { minPrice: '700', maxPrice: '1000' })).toEqual([
      'HAMLET', 'CUP-FINAL',
    ]);
  });

  it('compares decimal prices exactly (no floating-point surprises)', async () => {
    const { app, token } = await setUpCatalogue();

    expect(await searchCodes(app, token, { minPrice: '499.99', maxPrice: '500.00' })).toEqual([
      'ROCK-FEB',
    ]);
  });

  it('works together with the other filters', async () => {
    const { app, token } = await setUpCatalogue();

    expect(
      await searchCodes(app, token, { category: 'concert', maxPrice: '1000', from: '2030-01-15' }),
    ).toEqual(['ROCK-FEB']);
  });

  it.each([
    ['minPrice is not a number', 'minPrice=cheap', 'minPrice'],
    ['maxPrice is negative', 'maxPrice=-5', 'maxPrice'],
  ])('returns 400 when %s', async (_scenario, query, field) => {
    const { app, token } = await setUpCatalogue();

    const response = await request(app)
      .get(`/api/events/search?${query}`)
      .set('Authorization', bearer(token));

    expect(response.status).toBe(400);
    expect(response.body.details[0].field).toBe(field);
  });

  it('returns 400 when minPrice is greater than maxPrice', async () => {
    const { app, token } = await setUpCatalogue();

    const response = await request(app)
      .get('/api/events/search?minPrice=100&maxPrice=50')
      .set('Authorization', bearer(token));

    expect(response.status).toBe(400);
    expect(response.body.details).toEqual([
      { field: 'maxPrice', message: '"maxPrice" must be greater than or equal to "minPrice"' },
    ]);
  });
});
