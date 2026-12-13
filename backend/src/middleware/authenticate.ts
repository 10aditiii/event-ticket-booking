import type { Request, RequestHandler } from 'express';
import type { AuthService } from '../auth/auth.service';
import type { PublicUser } from '../users/user.types';
import { UnauthorizedError } from '../errors/app-error';

/**
 * Builds middleware that only lets requests with a valid
 * "Authorization: Bearer <token>" header through, and attaches the
 * logged-in user to `req.user` for the route handlers that follow.
 */
export function createAuthenticate(authService: AuthService): RequestHandler {
  return (req, _res, next) => {
    const [scheme, token] = (req.headers.authorization ?? '').split(' ');
    if (scheme !== 'Bearer' || !token) {
      throw new UnauthorizedError('Authentication required');
    }

    req.user = authService.authenticate(token);
    next();
  };
}

/**
 * Returns the logged-in user for a request that has passed `authenticate`.
 * Throws 401 if called on a route that forgot to use `authenticate`,
 * so handlers never have to deal with "maybe undefined".
 */
export function currentUser(req: Request): PublicUser {
  if (!req.user) {
    throw new UnauthorizedError('Authentication required');
  }
  return req.user;
}
