import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createDatabase, type DB } from '../../src/db/database';

describe('Database connection settings for a file database', () => {
  let dir: string;
  let db: DB;

  beforeEach(() => {
    dir = fs.mkdtempSync(path.join(os.tmpdir(), 'db-settings-'));
    db = createDatabase(path.join(dir, 'app.db'));
  });

  afterEach(() => {
    db.close();
    fs.rmSync(dir, { recursive: true, force: true });
  });

  it('uses write-ahead logging so readers never block the writer', () => {
    expect(db.pragma('journal_mode', { simple: true })).toBe('wal');
  });

  it('waits for a busy database instead of failing straight away', () => {
    // e.g. `npm run seed:demo` writing while the server is handling a booking
    expect(db.pragma('busy_timeout', { simple: true })).toBeGreaterThanOrEqual(5000);
  });
});
