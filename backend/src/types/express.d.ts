import type { PublicUser } from '../users/user.types';

/**
 * Teaches TypeScript that Express requests can carry the logged-in user.
 * The authenticate middleware sets `req.user`; routes after it can read it.
 * (This is called "declaration merging": we add a field to Express's own type.)
 */
declare global {
  namespace Express {
    interface Request {
      user?: PublicUser;
    }
  }
}

export {};
