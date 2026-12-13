import { Router } from 'express';
import type { AuthService } from './auth.service';
import { loginSchema, registerSchema } from './auth.schemas';
import { validate } from '../validation/validate';
import { UnauthorizedError } from '../errors/app-error';

/** HTTP layer for /api/auth: translates requests into service calls. */
export function createAuthRouter(authService: AuthService): Router {
  const router = Router();

  // Errors thrown here (ValidationError, ConflictError, ...) are handled by errorHandler.
  router.post('/register', async (req, res) => {
    const input = validate(registerSchema, req.body);
    const user = await authService.register(input);
    res.status(201).json({ user });
  });

  router.post('/login', async (req, res) => {
    const input = validate(loginSchema, req.body);
    const result = await authService.login(input);
    res.json(result);
  });

  router.get('/me', (req, res) => {
    // Expected header format: "Authorization: Bearer <token>"
    const [scheme, token] = (req.headers.authorization ?? '').split(' ');
    if (scheme !== 'Bearer' || !token) {
      throw new UnauthorizedError('Authentication required');
    }

    const user = authService.authenticate(token);
    res.json({ user });
  });

  return router;
}
