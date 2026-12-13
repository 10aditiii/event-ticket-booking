import { z } from 'zod';
import { EVENT_CATEGORIES } from './event.types';

/** Rules for the POST /api/events request body. */
export const createEventSchema = z.object({
  code: z.string(),
  name: z.string(),
  venue: z.string(),
  category: z.enum(EVENT_CATEGORIES),
  startsAt: z.string(),
  price: z.number(),
  seatsAvailable: z.number().int(),
});

export type CreateEventInput = z.infer<typeof createEventSchema>;
