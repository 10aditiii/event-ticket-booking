import { ApiError } from '../api/client';

/**
 * Turns anything thrown into a message we can show the user.
 * Validation errors list each field's message instead of the generic "Validation failed".
 */
export function errorMessage(caught: unknown): string {
  if (!(caught instanceof ApiError)) return 'Something went wrong. Please try again.';
  if (caught.details.length > 0) return caught.details.map((detail) => detail.message).join('. ');
  return caught.message;
}
