import { z } from 'zod';

/**
 * Reusable zod building blocks, so the same kind of field is validated
 * (and worded) the same way everywhere in the API.
 */

/** A required piece of text: trimmed, not blank, with a maximum length. */
export function requiredText(label: string, maxLength: number) {
  return z
    .string({ error: `${label} is required` })
    .trim()
    .min(1, `${label} is required`)
    .max(maxLength, `${label} must be at most ${maxLength} characters`);
}

/** An email address: trimmed and lower-cased before it is checked. */
export function emailAddress() {
  return z
    .string({ error: 'Email is required' })
    .trim()
    .toLowerCase()
    .pipe(z.email('Email must be a valid email address'));
}

/** Rules for the :id part of URLs like /api/events/42 (the text "42" becomes the number 42). */
export const idParamSchema = z.object({
  id: z.coerce
    .number({ error: 'Id must be a positive whole number' })
    .int('Id must be a positive whole number')
    .positive('Id must be a positive whole number'),
});
