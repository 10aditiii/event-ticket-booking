import { z } from 'zod';

/**
 * Rules for the POST /api/auth/register request body.
 * zod checks the shape AND cleans the data (trimming, lowercasing).
 */
export const registerSchema = z.object({
  name: z
    .string({ error: 'Name is required' })
    .trim()
    .min(1, 'Name is required')
    .max(100, 'Name must be at most 100 characters'),
  email: z
    .string({ error: 'Email is required' })
    .trim()
    .toLowerCase()
    .pipe(z.email('Email must be a valid email address')),
  password: z
    .string({ error: 'Password is required' })
    .min(8, 'Password must be at least 8 characters')
    .max(72, 'Password must be at most 72 characters'),
});

/**
 * Rules for the POST /api/auth/login request body.
 * Deliberately looser than registration: we only need *something* to compare,
 * and a wrong-but-well-formed login should get 401, not a hint about the rules.
 */
export const loginSchema = z.object({
  email: z.string({ error: 'Email is required' }).trim().toLowerCase().min(1, 'Email is required'),
  password: z.string({ error: 'Password is required' }).min(1, 'Password is required'),
});
