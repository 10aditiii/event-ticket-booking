import { z } from 'zod';

/** Rules for the POST /api/events/:id/book request body. */
export const bookTicketsSchema = z.object({
  tickets: z.number(),
});

export type BookTicketsInput = z.infer<typeof bookTicketsSchema>;
