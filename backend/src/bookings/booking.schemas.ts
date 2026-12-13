import { z } from 'zod';

/** Rules for the POST /api/events/:id/book request body. */
export const bookTicketsSchema = z.object({
  tickets: z
    .number({ error: 'Tickets must be a number' })
    .int('Tickets must be a whole number')
    .min(1, 'You must book at least 1 ticket'),
});

export type BookTicketsInput = z.infer<typeof bookTicketsSchema>;
