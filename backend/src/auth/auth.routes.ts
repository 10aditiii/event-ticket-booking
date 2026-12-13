import { Router } from 'express';
import type { AuthService } from './auth.service';

/** HTTP layer for /api/auth: translates requests into service calls. */
export function createAuthRouter(authService: AuthService): Router {
  const router = Router();

  router.post('/register', async (req, res) => {
    const user = await authService.register(req.body);
    res.status(201).json({ user });
  });

  return router;
}