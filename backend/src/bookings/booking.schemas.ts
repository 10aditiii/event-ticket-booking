import { z } from 'zod';
import { positiveWholeNumber } from '../validation/fields';

/** Rules for the POST /api/events/:id/book request body. */
export const bookTicketsSchema = z.object({
  tickets: positiveWholeNumber('Tickets', 'ticket'),
});

export type BookTicketsInput = z.infer<typeof bookTicketsSchema>;
