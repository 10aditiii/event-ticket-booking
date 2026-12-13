import bcrypt from 'bcryptjs';
import { ConflictError, UnauthorizedError } from '../errors/app-error';
import type { UserRepository } from '../users/user.repository';
import { toPublicUser, type PublicUser } from '../users/user.types';
import type { TokenService } from './token.service';

/** bcrypt cost factor: each +1 doubles the hashing work. */
const BCRYPT_ROUNDS = 10;

export interface RegisterInput {
  name: string;
  email: string;
  password: string;
}

export interface LoginInput {
  email: string;
  password: string;
}

export interface LoginResult {
  token: string;
  user: PublicUser;
}

/** Registration and login rules. Knows nothing about HTTP or JWT internals. */
export class AuthService {
  constructor(
    private readonly users: UserRepository,
    private readonly tokens: TokenService,
  ) {}

  async register(input: RegisterInput): Promise<PublicUser> {
    // Check before hashing: no point spending time on bcrypt for a doomed request.
    if (this.users.findByEmail(input.email)) {
      throw new ConflictError('Email is already registered');
    }

    const passwordHash = await bcrypt.hash(input.password, BCRYPT_ROUNDS);
    const user = this.users.create({ name: input.name, email: input.email, passwordHash });
    return toPublicUser(user);
  }

  async login(input: LoginInput): Promise<LoginResult> {
    const user = this.users.findByEmail(input.email);
    const passwordMatches = user !== undefined && (await bcrypt.compare(input.password, user.passwordHash));

    // Same message for "no such email" and "wrong password", so attackers
    // cannot use the login form to discover which emails are registered.
    if (!user || !passwordMatches) {
      throw new UnauthorizedError('Invalid email or password');
    }

    return { token: this.tokens.issueFor(user.id), user: toPublicUser(user) };
  }

  /**
   * Turns a token into the user it belongs to.
   * The user is re-loaded from the database, so a deleted user's old
   * token stops working immediately.
   */
  authenticate(token: string): PublicUser {
    const userId = this.tokens.verify(token);
    const user = this.users.findById(userId);

    if (!user) {
      throw new UnauthorizedError('Invalid or expired token');
    }

    return toPublicUser(user);
  }
}
