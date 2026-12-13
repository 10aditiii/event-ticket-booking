import { z } from 'zod';
import { emailAddress, requiredText } from '../validation/fields';

/**
 * Rules for the POST /api/auth/register request body.
 * zod checks the shape AND cleans the data (trimming, lowercasing).
 */
export const registerSchema = z.object({
  name: requiredText('Name', 100),
  email: emailAddress(),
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
