import jwt from 'jsonwebtoken';
import { UnauthorizedError } from '../errors/app-error';

/** How long a login token stays valid. */
const TOKEN_LIFETIME = '24h';

/**
 * Creates and checks JSON Web Tokens.
 * Keeping all JWT details here means no other file needs to know
 * which library, algorithm or lifetime we use.
 */
export class TokenService {
  constructor(private readonly secret: string) {}

  /** Issues a signed token whose subject ("sub") is the user's id. */
  issueFor(userId: number): string {
    return jwt.sign({}, this.secret, { subject: String(userId), expiresIn: TOKEN_LIFETIME });
  }

  /**
   * Checks the signature and expiry of a token and returns the user id inside it.
   * Throws UnauthorizedError for anything forged, tampered with, expired or malformed.
   */
  verify(token: string): number {
    try {
      const payload = jwt.verify(token, this.secret, { algorithms: ['HS256'] });
      const userId = typeof payload === 'object' ? Number(payload.sub) : NaN;
      if (!Number.isInteger(userId)) {
        throw new Error('Token has no valid subject');
      }
      return userId;
    } catch {
      throw new UnauthorizedError('Invalid or expired token');
    }
  }
}
