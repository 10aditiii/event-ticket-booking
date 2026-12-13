import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { buildTestApp, fixedClock, TEST_JWT_SECRET } from '../helpers/testApp';
import { insertEvent } from '../helpers/events';
import { bookTickets } from '../helpers/bookings';
import { countRows } from '../helpers/db';
import { createApp } from '../../src/app';
import { createDatabase, type DB } from '../../src/db/database';
import { EventRepository } from '../../src/events/event.repository';
import { UserRepository } from '../../src/users/user.repository';
import { TokenService } from '../../src/auth/token.service';

const NOW = '2030-01-01T12:00:00.000Z';
const FUTURE = '2030-06-01T19:30:00.000Z';

/**
 * Creates `count` different users straight in the database and returns a valid
 * login token for each one.
 *
 * Going through the register/login API would run bcrypt twice per user, which
 * is slow by design (20+ hashes for 10 users) and made these tests time out on
 * slower machines. Registration and login have their own tests; here we only
 * need logged-in users, so we skip the hashing.
 */
function createUsersWithTokens(db: DB, count: number): string[] {
  const users = new UserRepository(db);
  const tokens = new TokenService(TEST_JWT_SECRET);
  return Array.from({ length: count }, (_, i) => {
    const user = users.create({
      name: `Fan ${i}`,
      email: `fan${i}@example.com`,
      passwordHash: 'not-a-real-hash',
    });
    return tokens.issueFor(user.id);
  });
}

function seatsLeft(db: DB, eventId: number): number {
  return new EventRepository(db).findById(eventId)!.seatsAvailable;
}

function statuses(responses: { status: number }[]) {
  return {
    booked: responses.filter((r) => r.status === 201).length,
    rejected: responses.filter((r) => r.status === 409).length,
  };
}

describe('Concurrent bookings never oversell an event', () => {
  it('lets exactly 5 of 10 simultaneous one-ticket bookings through for 5 seats', async () => {
    const { app, db } = buildTestApp({ now: fixedClock(NOW) });
    const event = insertEvent(db, { code: 'LAST-SEATS', startsAt: FUTURE, seatsAvailable: 5 });
    const tokens = createUsersWithTokens(db, 10);

    // All ten requests are in flight at the same time.
    const responses = await Promise.all(tokens.map((token) => bookTickets(app, token, event.id, 1)));

    expect(statuses(responses)).toEqual({ booked: 5, rejected: 5 });
    expect(seatsLeft(db, event.id)).toBe(0);
    expect(countRows(db, 'bookings')).toBe(5);
  });

  it('accepts only one of three simultaneous 3-ticket bookings for 5 seats', async () => {
    const { app, db } = buildTestApp({ now: fixedClock(NOW) });
    const event = insertEvent(db, { code: 'BIG-GROUPS', startsAt: FUTURE, seatsAvailable: 5 });
    const tokens = createUsersWithTokens(db, 3);

    const responses = await Promise.all(tokens.map((token) => bookTickets(app, token, event.id, 3)));

    expect(statuses(responses)).toEqual({ booked: 1, rejected: 2 });
    expect(seatsLeft(db, event.id)).toBe(2);
    expect(countRows(db, 'bookings')).toBe(1);
  });

  it('holds across two app instances sharing one database file (like two server processes)', async () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'booking-race-'));
    const file = path.join(dir, 'race.db');
    const dbA = createDatabase(file);
    const dbB = createDatabase(file);
    try {
      const appA = createApp({ db: dbA, jwtSecret: TEST_JWT_SECRET, now: fixedClock(NOW) });
      const appB = createApp({ db: dbB, jwtSecret: TEST_JWT_SECRET, now: fixedClock(NOW) });
      const event = insertEvent(dbA, { code: 'TWO-SERVERS', startsAt: FUTURE, seatsAvailable: 4 });
      const tokens = createUsersWithTokens(dbA, 8);

      // Alternate the requests between the two "servers".
      const responses = await Promise.all(
        tokens.map((token, i) => bookTickets(i % 2 === 0 ? appA : appB, token, event.id, 1)),
      );

      expect(statuses(responses)).toEqual({ booked: 4, rejected: 4 });
      expect(seatsLeft(dbB, event.id)).toBe(0);
      expect(countRows(dbA, 'bookings')).toBe(4);
    } finally {
      dbA.close();
      dbB.close();
      fs.rmSync(dir, { recursive: true, force: true });
    }
  });

  it('rejects a booking whose seats were taken between the check and the update, writing nothing', async () => {
    const { app, db } = buildTestApp({ now: fixedClock(NOW) });
    const event = insertEvent(db, { code: 'LOST-RACE', startsAt: FUTURE, seatsAvailable: 5 });
    const [token] = createUsersWithTokens(db, 1);
    // Simulate another process winning the race: the conditional UPDATE matches no row.
    const reserve = jest.spyOn(EventRepository.prototype, 'reserveSeats').mockReturnValueOnce(false);

    const response = await bookTickets(app, token, event.id, 2);

    expect(response.status).toBe(409);
    expect(response.body).toEqual({ error: 'Not enough seats left' });
    expect(countRows(db, 'bookings')).toBe(0);
    expect(seatsLeft(db, event.id)).toBe(5);
    reserve.mockRestore();
  });
});
