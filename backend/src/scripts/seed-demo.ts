/**
 * Command-line script: adds sample events to an empty database.
 *
 * Run with:  npm run seed:demo
 */
import { getDatabasePath, loadEnvFile } from '../config';
import { createDatabase } from '../db/database';
import { EventRepository } from '../events/event.repository';
import { EventService } from '../events/event.service';
import { seedDemoEvents } from '../events/demo-seeder';

loadEnvFile();
const db = createDatabase(getDatabasePath());

try {
  const repository = new EventRepository(db);
  const now = new Date();
  const created = seedDemoEvents(new EventService(repository, () => now), repository, now);
  console.log(
    created > 0
      ? `✅ Created ${created} demo events`
      : 'ℹ️  Events already exist, so no demo events were added',
  );
} catch (error) {
  console.error('❌', error instanceof Error ? error.message : error);
  process.exitCode = 1;
} finally {
  db.close();
}
