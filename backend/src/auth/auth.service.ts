import bcrypt from 'bcryptjs';
import type { UserRepository } from '../users/user.repository';
import { toPublicUser, type PublicUser } from '../users/user.types';

/** bcrypt cost factor: each +1 doubles the hashing work. */
const BCRYPT_ROUNDS = 10;

export interface RegisterInput {
  name: string;
  email: string;
  password: string;
}

/** Thrown when someone tries to register with an email that is already taken. */
export class EmailAlreadyRegisteredError extends Error {
  constructor() {
    super('Email is already registered');
  }
}

/** Registration and (soon) login rules. Knows nothing about HTTP. */
export class AuthService {
  constructor(private readonly users: UserRepository) {}

  async register(input: RegisterInput): Promise<PublicUser> {
    // Check before hashing: no point spending time on bcrypt for a doomed request.
    if (this.users.findByEmail(input.email)) {
      throw new EmailAlreadyRegisteredError();
    }

    const passwordHash = await bcrypt.hash(input.password, BCRYPT_ROUNDS);
    const user = this.users.create({ name: input.name, email: input.email, passwordHash });
    return toPublicUser(user);
  }
}
