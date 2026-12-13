import { createApp } from '../../src/app';
import { createDatabase } from '../../src/db/database';

/** A fixed secret used only in tests, so tests can verify the tokens they receive. */
export const TEST_JWT_SECRET = 'test-secret-do-not-use-in-production';

export interface TestAppOptions {
  /** A fake clock, so tests can decide what "now" is (e.g. to test past/future rules). */
  now?: () => Date;
}

/**
 * Builds a fresh app backed by a brand-new in-memory database.
 * Every test that calls this gets its own isolated world.
 */
export function buildTestApp(options: TestAppOptions = {}) {
  const db = createDatabase(':memory:');
  const app = createApp({ db, jwtSecret: TEST_JWT_SECRET, ...options });
  return { app, db };
}

/** Returns a clock function that always says it is the given moment. */
export function fixedClock(isoDateTime: string): () => Date {
  return () => new Date(isoDateTime);
}
