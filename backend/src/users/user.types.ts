export type Role = 'user' | 'admin';

/** A user as the application sees it (camelCase, includes the hash). */
export interface User {
  id: number;
  name: string;
  email: string;
  passwordHash: string;
  role: Role;
  createdAt: string;
}

/** The safe view of a user that we send to clients: never includes the hash. */
export type PublicUser = Pick<User, 'id' | 'name' | 'email' | 'role'>;

export function toPublicUser(user: User): PublicUser {
  return { id: user.id, name: user.name, email: user.email, role: user.role };
}