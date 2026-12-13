import { ApiError } from '../api/client';

/** Turns anything thrown into a message we can show the user. */
export function errorMessage(caught: unknown): string {
  return caught instanceof ApiError ? caught.message : 'Something went wrong. Please try again.';
}
