import { createApp } from '../../src/app';
import { createDatabase } from '../../src/db/database';

/** A fixed secret used only in tests, so tests can verify the tokens they receive. */
export const TEST_JWT_SECRET = 'test-secret-do-not-use-in-production';

/**
 * Builds a fresh app backed by a brand-new in-memory database.
 * Every test that calls this gets its own isolated world.
 */
export function buildTestApp() {
  const db = createDatabase(':memory:');
  const app = createApp({ db, jwtSecret: TEST_JWT_SECRET });
  return { app, db };
}
