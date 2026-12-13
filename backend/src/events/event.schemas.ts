import { z } from 'zod';
import { EVENT_CATEGORIES } from './event.types';
import { requiredText } from '../validation/fields';

/** Rules for the POST /api/events request body. */
export const createEventSchema = z.object({
  code: z
    .string({ error: 'Code is required' })
    .trim()
    .toUpperCase()
    .regex(/^[A-Z0-9-]{3,20}$/, 'Code must be 3-20 letters, numbers or hyphens'),
  name: requiredText('Name', 120),
  venue: requiredText('Venue', 120),
  category: z.enum(EVENT_CATEGORIES, {
    error: `Category must be one of: ${EVENT_CATEGORIES.join(', ')}`,
  }),
  // Accepts "2030-06-01T19:30:00Z" or "2030-06-02T01:00:00+05:30"; always stored in UTC.
  startsAt: z.iso
    .datetime({ offset: true, error: 'Start date must be an ISO 8601 date-time, e.g. 2030-06-01T19:30:00Z' })
    .transform((value) => new Date(value).toISOString()),
  price: z
    .number({ error: 'Price is required' })
    .min(0, 'Price cannot be negative')
    .max(1_000_000, 'Price must be at most 1,000,000')
    .refine(
      (value) => Math.abs(value * 100 - Math.round(value * 100)) < 1e-6,
      'Price can have at most 2 decimal places',
    ),
  seatsAvailable: z
    .number({ error: 'Seats available is required' })
    .int('Seats available must be a whole number')
    .min(0, 'Seats available cannot be negative')
    .max(100_000, 'Seats available must be at most 100,000'),
});

export type CreateEventInput = z.infer<typeof createEventSchema>;

/**
 * Rules for the PUT /api/events/:id request body: the same fields as create,
 * all optional, except seatsAvailable, which is silently dropped because seats
 * only change through add-seats and bookings.
 */
export const updateEventSchema = createEventSchema
  .omit({ seatsAvailable: true })
  .partial()
  .refine((fields) => Object.keys(fields).length > 0, 'Provide at least one field to update');

export type UpdateEventInput = z.infer<typeof updateEventSchema>;

/** Treats a blank query value (?name=) the same as a missing one. */
function blankAsMissing(value: unknown): unknown {
  return typeof value === 'string' && value.trim() === '' ? undefined : value;
}

/**
 * A date filter: either a calendar date ("2030-03-05") or a full ISO date-time.
 * A calendar date means the START of that day for `from` and the END of it for `to`
 * (in UTC), so "from 5 March to 5 March" includes everything on 5 March.
 */
function dateFilter(boundary: 'startOfDay' | 'endOfDay') {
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

/** Rules for the query string of GET /api/events/search. Every filter is optional. */
export const searchEventsSchema = z
  .object({
    name: z.preprocess(blankAsMissing, z.string().trim().max(120).optional()),
    venue: z.preprocess(blankAsMissing, z.string().trim().max(120).optional()),
    category: z.preprocess(
      blankAsMissing,
      z
        .enum(EVENT_CATEGORIES, { error: `Category must be one of: ${EVENT_CATEGORIES.join(', ')}` })
        .optional(),
    ),
    from: z.preprocess(blankAsMissing, dateFilter('startOfDay').optional()),
    to: z.preprocess(blankAsMissing, dateFilter('endOfDay').optional()),
  })
  .refine((filters) => !filters.from || !filters.to || filters.from <= filters.to, {
    error: '"to" must be on or after "from"',
    path: ['to'],
  });

export type SearchEventsInput = z.infer<typeof searchEventsSchema>;
