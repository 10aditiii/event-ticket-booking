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

/**
 * Wraps a schema for an optional query-string value. Browsers send blank
 * form fields as "?name=", so a blank value is treated the same as a missing one.
 */
export function optionalQuery<T extends z.ZodType>(schema: T) {
  return z.preprocess(
    (value) => (typeof value === 'string' && value.trim() === '' ? undefined : value),
    schema.optional(),
  );
}

/**
 * A date filter: either a calendar date ("2030-03-05") or a full ISO date-time.
 * A calendar date means the START of that day for a lower bound and the END of it
 * for an upper bound (in UTC), so "from 5 March to 5 March" covers all of 5 March.
 */
export function dateBoundary(boundary: 'startOfDay' | 'endOfDay') {
  return z
    .union([z.iso.date(), z.iso.datetime({ offset: true })], {
      error: 'Must be a date (YYYY-MM-DD) or an ISO 8601 date-time',
    })
    .transform((value) => {
      if (value.length === 10) {
        return boundary === 'startOfDay' ? `${value}T00:00:00.000Z` : `${value}T23:59:59.999Z`;
      }
      return new Date(value).toISOString();
    });
}

/** A whole number of at least 1, e.g. tickets to book or seats to add. */
export function positiveWholeNumber(label: string, unit: string) {
  return z
    .number({ error: `${label} must be a number` })
    .int(`${label} must be a whole number`)
    .min(1, `${label} must be at least 1 ${unit}`);
}
