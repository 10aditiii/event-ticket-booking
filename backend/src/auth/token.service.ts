import jwt from 'jsonwebtoken';

/** How long a login token stays valid. */
const TOKEN_LIFETIME = '24h';

/**
 * Creates (and, from the next cycle, checks) JSON Web Tokens.
 * Keeping all JWT details here means no other file needs to know
 * which library, algorithm or lifetime we use.
 */
export class TokenService {
  constructor(private readonly secret: string) {}

  /** Issues a signed token whose subject ("sub") is the user's id. */
  issueFor(userId: number): string {
    return jwt.sign({}, this.secret, { subject: String(userId), expiresIn: TOKEN_LIFETIME });
  }
}
