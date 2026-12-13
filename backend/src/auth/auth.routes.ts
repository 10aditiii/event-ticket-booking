import { Router, type RequestHandler } from 'express';
import type { AuthService } from './auth.service';
import { loginSchema, registerSchema } from './auth.schemas';
import { validate } from '../validation/validate';

/** HTTP layer for /api/auth: translates requests into service calls. */
export function createAuthRouter(authService: AuthService, authenticate: RequestHandler): Router {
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

  // `authenticate` runs first; if it lets the request through, req.user is set.
  router.get('/me', authenticate, (req, res) => {
    res.json({ user: req.user });
  });

  return router;
}
