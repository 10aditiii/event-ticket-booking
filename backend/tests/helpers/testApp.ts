import { createApp } from '../../src/app';
import { createDatabase } from '../../src/db/database';

/**
 * Builds a fresh app backed by a brand-new in-memory database.
 * Every test that calls this gets its own isolated world.
 */
export function buildTestApp() {
  const db = createDatabase(':memory:');
  const app = createApp({ db });
  return { app, db };
}