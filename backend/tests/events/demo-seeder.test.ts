import { createDatabase } from '../../src/db/database';
import { EventRepository } from '../../src/events/event.repository';
import { EventService } from '../../src/events/event.service';
import { seedDemoEvents } from '../../src/events/demo-seeder';
import { countRows } from '../helpers/db';
import { insertEvent } from '../helpers/events';

const NOW = new Date('2030-01-01T12:00:00.000Z');

function setUp() {
  const db = createDatabase(':memory:');
  const repository = new EventRepository(db);
  const service = new EventService(repository, () => NOW);
  return { db, repository, service };
}

describe('seedDemoEvents', () => {
  it('creates a varied set of upcoming sample events when the database has none', () => {
    const { db, repository, service } = setUp();

    const created = seedDemoEvents(service, repository, NOW);

    expect(created).toBeGreaterThanOrEqual(6);
    expect(countRows(db, 'events')).toBe(created);
    const events = service.search({});
    expect(events).toHaveLength(created); // all of them are in the future
    expect(new Set(events.map((event) => event.category))).toEqual(
      new Set(['concert', 'conference', 'sports', 'theatre']),
    );
  });

  it('does nothing if any events already exist (safe to run again)', () => {
    const { db, repository, service } = setUp();
    insertEvent(db);

    const created = seedDemoEvents(service, repository, NOW);

    expect(created).toBe(0);
    expect(countRows(db, 'events')).toBe(1);
  });
});
