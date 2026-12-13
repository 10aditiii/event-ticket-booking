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

/** Rules for the :id part of URLs like /api/events/42. */
export const idParamSchema = z.object({
  id: z.coerce
    .number({ error: 'Id must be a positive whole number' })
    .int('Id must be a positive whole number')
    .positive('Id must be a positive whole number'),
});
