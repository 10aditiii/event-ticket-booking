import { Router } from 'express';
import { EmailAlreadyRegisteredError, type AuthService } from './auth.service';
import { registerSchema } from './auth.schemas';

/** HTTP layer for /api/auth: translates requests into service calls. */
export function createAuthRouter(authService: AuthService): Router {
  const router = Router();

  router.post('/register', async (req, res) => {
    const parsed = registerSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        error: 'Validation failed',
        details: parsed.error.issues.map((issue) => ({
          field: issue.path.join('.'),
          message: issue.message,
        })),
      });
      return;
    }

    try {
      const user = await authService.register(parsed.data);
      res.status(201).json({ user });
    } catch (error) {
      if (error instanceof EmailAlreadyRegisteredError) {
        res.status(409).json({ error: error.message });
        return;
      }
      throw error;
    }
  });

  return router;
}
