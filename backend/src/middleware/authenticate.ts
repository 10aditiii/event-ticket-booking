import type { RequestHandler } from 'express';
import type { AuthService } from '../auth/auth.service';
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
