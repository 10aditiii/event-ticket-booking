import bcrypt from 'bcryptjs';
import type { UserRepository } from '../users/user.repository';
import { toPublicUser, type PublicUser } from '../users/user.types';
import { validate } from '../validation/validate';
import { registerSchema } from './auth.schemas';

/** bcrypt cost factor: each +1 doubles the hashing work. */
const BCRYPT_ROUNDS = 10;

export interface SeedAdminInput {
  name: string;
  email: string;
  password: string;
}

export interface SeedAdminResult {
  /** What happened: a new admin was made, an existing user was promoted, or nothing changed. */
  status: 'created' | 'promoted' | 'unchanged';
  user: PublicUser;
}

/**
 * Makes sure an admin account exists for the given email.
 * Idempotent: safe to run as often as you like.
 *   - email not registered     → create a new admin
 *   - registered as a 'user'   → promote to admin (their password is kept)
 *   - already an admin         → do nothing
 */
export async function seedAdmin(
  users: UserRepository,
  rawInput: SeedAdminInput,
): Promise<SeedAdminResult> {
  // Same rules as normal registration (trimmed, lowercased email, 8–72 char password).
  const input = validate(registerSchema, rawInput);

  const existing = users.findByEmail(input.email);

  if (!existing) {
    const passwordHash = await bcrypt.hash(input.password, BCRYPT_ROUNDS);
    const user = users.create({ name: input.name, email: input.email, passwordHash, role: 'admin' });
    return { status: 'created', user: toPublicUser(user) };
  }

  if (existing.role === 'admin') {
    return { status: 'unchanged', user: toPublicUser(existing) };
  }

  const promoted = users.updateRole(existing.id, 'admin');
  return { status: 'promoted', user: toPublicUser(promoted) };
}
