import type { RequestHandler } from 'express';
import { ForbiddenError, UnauthorizedError } from '../errors/app-error';

/**
 * Guards admin-only routes. Must run AFTER `authenticate`, which sets req.user.
 *   - no user on the request → 401 (we don't know who you are)
 *   - user is not an admin   → 403 (we know who you are, and you can't do this)
 */
export const requireAdmin: RequestHandler = (req, _res, next) => {
  if (!req.user) {
    throw new UnauthorizedError('Authentication required');
  }

  if (req.user.role !== 'admin') {
    throw new ForbiddenError('Admin access required');
  }

  next();
};
