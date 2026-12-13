/**
 * Command-line script: creates (or promotes) the admin account described
 * by ADMIN_NAME, ADMIN_EMAIL and ADMIN_PASSWORD in backend/.env.
 *
 * Run with:  npm run seed:admin
 */
import { getDatabasePath, loadEnvFile, requireEnv } from '../config';
import { createDatabase } from '../db/database';
import { UserRepository } from '../users/user.repository';
import { seedAdmin } from '../auth/admin-seeder';
import { ValidationError } from '../errors/app-error';

const MESSAGES = {
  created: 'Created admin account',
  promoted: 'Promoted existing user to admin',
  unchanged: 'Admin account already exists, nothing to do',
} as const;

async function main(): Promise<void> {
  loadEnvFile();
  const db = createDatabase(getDatabasePath());

  try {
    const result = await seedAdmin(new UserRepository(db), {
      name: process.env.ADMIN_NAME ?? 'Administrator',
      email: requireEnv('ADMIN_EMAIL'),
      password: requireEnv('ADMIN_PASSWORD'),
    });
    console.log(`✅ ${MESSAGES[result.status]}: ${result.user.email}`);
  } finally {
    db.close();
  }
}

main().catch((error: unknown) => {
  if (error instanceof ValidationError) {
    console.error('❌ Invalid admin details:', error.details);
  } else {
    console.error('❌', error instanceof Error ? error.message : error);
  }
  process.exitCode = 1;
});
