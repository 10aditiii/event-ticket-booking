import request from 'supertest';
import type { Express } from 'express';
import type { DB } from '../../src/db/database';
import { EventRepository } from '../../src/events/event.repository';
import type { EventDto, EventRecord } from '../../src/events/event.types';
import { bearer } from './auth';

/** A valid request body for POST /api/events. Spread and override per test. */
export const validEvent = {
  code: 'ROCK-2030',
  name: 'Rock Night',
  venue: 'City Arena',
  category: 'concert',
  startsAt: '2030-06-01T19:30:00.000Z',
  price: 499.99,
  seatsAvailable: 100,
};

/** Creates an event through the real API (as an admin) and returns it. */
export async function createEvent(
  app: Express,
  adminToken: string,
  overrides: Partial<typeof validEvent> = {},
): Promise<EventDto> {
  const response = await request(app)
    .post('/api/events')
    .set('Authorization', bearer(adminToken))
    .send({ ...validEvent, ...overrides });
  if (response.status !== 201) {
    throw new Error(`createEvent failed: ${response.status} ${JSON.stringify(response.body)}`);
  }
  return response.body.event;
}

/**
 * Inserts an event straight into the database, skipping API rules.
 * Useful for situations the API forbids, such as an event in the past.
 */
export function insertEvent(db: DB, overrides: Partial<EventRecord> = {}): EventRecord {
  return new EventRepository(db).create({
    code: 'PAST-2020',
    name: 'Old Show',
    venue: 'Old Hall',
    category: 'theatre',
    startsAt: '2020-01-01T18:00:00.000Z',
    priceCents: 1000,
    seatsAvailable: 10,
    ...overrides,
  });
}
