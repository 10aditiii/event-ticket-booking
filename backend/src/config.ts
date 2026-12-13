import { existsSync } from 'node:fs';

/**
 * Loads KEY=value lines from a .env file into process.env, if the file exists.
 * Variables already set in the real environment are NOT overwritten.
 * (Uses Node's built-in loader, so no extra package is needed.)
 */
export function loadEnvFile(path = '.env'): void {
  if (existsSync(path)) {
    process.loadEnvFile(path);
  }
}

/** Reads a required environment variable, failing fast with a helpful message. */
export function requireEnv(name: string): string {
  const value = process.env[name];
  if (!value) {
    throw new Error(`Missing required environment variable ${name}. See backend/.env.example.`);
  }
  return value;
}

/** Where the SQLite database file lives (shared by the server and scripts). */
export function getDatabasePath(): string {
  return process.env.DATABASE_PATH ?? 'event-booking.db';
}

/** Everything the server needs to start, read from the environment. */
export function loadConfig() {
  loadEnvFile();

  return {
    port: Number(process.env.PORT) || 3000,
    databasePath: getDatabasePath(),
    jwtSecret: requireEnv('JWT_SECRET'),
  };
}
