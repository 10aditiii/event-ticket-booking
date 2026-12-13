import bcrypt from 'bcryptjs';
import { ConflictError } from '../errors/app-error';
import type { UserRepository } from '../users/user.repository';
import { toPublicUser, type PublicUser } from '../users/user.types';

/** bcrypt cost factor: each +1 doubles the hashing work. */
const BCRYPT_ROUNDS = 10;

export interface RegisterInput {
  name: string;
  email: string;
  password: string;
}

/** Registration and (soon) login rules. Knows nothing about HTTP. */
export class AuthService {
  constructor(private readonly users: UserRepository) {}

  async register(input: RegisterInput): Promise<PublicUser> {
    // Check before hashing: no point spending time on bcrypt for a doomed request.
    if (this.users.findByEmail(input.email)) {
      throw new ConflictError('Email is already registered');
    }

    const passwordHash = await bcrypt.hash(input.password, BCRYPT_ROUNDS);
    const user = this.users.create({ name: input.name, email: input.email, passwordHash });
    return toPublicUser(user);
  }
}
