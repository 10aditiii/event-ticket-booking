import bcrypt from 'bcryptjs';

/** bcrypt cost factor: each +1 doubles the hashing work. */
const BCRYPT_ROUNDS = 10;

/** Turns a plain-text password into a one-way bcrypt hash for storage. */
export function hashPassword(plainText: string): Promise<string> {
  return bcrypt.hash(plainText, BCRYPT_ROUNDS);
}

/** Checks a plain-text password against a stored bcrypt hash. */
export function verifyPassword(plainText: string, passwordHash: string): Promise<boolean> {
  return bcrypt.compare(plainText, passwordHash);
}
