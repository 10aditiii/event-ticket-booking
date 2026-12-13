import type { DB } from '../db/database';
import type { Role, User } from './user.types';

/** A row exactly as stored in SQLite (snake_case columns). */
interface UserRow {
  id: number;
  name: string;
  email: string;
  password_hash: string;
  role: Role;
  created_at: string;
}

/** Converts a database row into the app's User shape. */
function toUser(row: UserRow): User {
  return {
    id: row.id,
    name: row.name,
    email: row.email,
    passwordHash: row.password_hash,
    role: row.role,
    createdAt: row.created_at,
  };
}

export interface NewUser {
  name: string;
  email: string;
  passwordHash: string;
  role?: Role;
}

/** Data access for the users table. Contains SQL and nothing else. */
export class UserRepository {
  constructor(private readonly db: DB) {}

  create(newUser: NewUser): User {
    const row = this.db
      .prepare(
        `INSERT INTO users (name, email, password_hash, role)
         VALUES (?, ?, ?, ?)
         RETURNING *`,
      )
      .get(newUser.name, newUser.email, newUser.passwordHash, newUser.role ?? 'user') as UserRow;

    return toUser(row);
  }

  /** Returns the user with this email, or undefined if there is none. */
  findByEmail(email: string): User | undefined {
    const row = this.db.prepare('SELECT * FROM users WHERE email = ?').get(email) as
      | UserRow
      | undefined;

    return row ? toUser(row) : undefined;
  }

  /** Returns the user with this id, or undefined if there is none. */
  findById(id: number): User | undefined {
    const row = this.db.prepare('SELECT * FROM users WHERE id = ?').get(id) as UserRow | undefined;

    return row ? toUser(row) : undefined;
  }

  /** Changes a user's role and returns the updated user. */
  updateRole(id: number, role: Role): User {
    const row = this.db
      .prepare('UPDATE users SET role = ? WHERE id = ? RETURNING *')
      .get(role, id) as UserRow;

    return toUser(row);
  }
}
