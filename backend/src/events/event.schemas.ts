import { z } from 'zod';
import { EVENT_CATEGORIES } from './event.types';
import { dateBoundary, optionalQuery, requiredText } from '../validation/fields';

/** One of the supported categories, with a message listing them. */
const categorySchema = z.enum(EVENT_CATEGORIES, {
  error: `Category must be one of: ${EVENT_CATEGORIES.join(', ')}`,
});

/** Rules for the POST /api/events request body. */
export const createEventSchema = z.object({
  code: z
    .string({ error: 'Code is required' })
    .trim()
    .toUpperCase()
    .regex(/^[A-Z0-9-]{3,20}$/, 'Code must be 3-20 letters, numbers or hyphens'),
  name: requiredText('Name', 120),
  venue: requiredText('Venue', 120),
  category: categorySchema,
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

/** A price in a query string. Query values are text, so z.coerce turns "499.99" into 499.99. */
const priceFilter = z.coerce.number({ error: 'Must be a number' }).min(0, 'Cannot be negative');

/** Rules for the query string of GET /api/events/search. Every filter is optional. */
export const searchEventsSchema = z
  .object({
    name: optionalQuery(z.string().trim().max(120)),
    venue: optionalQuery(z.string().trim().max(120)),
    category: optionalQuery(categorySchema),
    from: optionalQuery(dateBoundary('startOfDay')),
    to: optionalQuery(dateBoundary('endOfDay')),
    minPrice: optionalQuery(priceFilter),
    maxPrice: optionalQuery(priceFilter),
  })
  .refine((filters) => !filters.from || !filters.to || filters.from <= filters.to, {
    error: '"to" must be on or after "from"',
    path: ['to'],
  })
  .refine(
    (filters) =>
      filters.minPrice === undefined ||
      filters.maxPrice === undefined ||
      filters.minPrice <= filters.maxPrice,
    { error: '"maxPrice" must be greater than or equal to "minPrice"', path: ['maxPrice'] },
  );

export type SearchEventsInput = z.infer<typeof searchEventsSchema>;

/** Rules for the POST /api/events/:id/add-seats request body. */
export const addSeatsSchema = z.object({
  seats: z
    .number({ error: 'Seats must be a number' })
    .int('Seats must be a whole number')
    .min(1, 'You must add at least 1 seat'),
});
