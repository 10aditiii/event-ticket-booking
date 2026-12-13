import { Router, type RequestHandler } from 'express';
import type { EventService } from './event.service';
import { createEventSchema } from './event.schemas';
import { validate } from '../validation/validate';
import { requireAdmin } from '../middleware/require-admin';

/** HTTP layer for /api/events. */
export function createEventRouter(eventService: EventService, authenticate: RequestHandler): Router {
  const router = Router();

  router.post('/', authenticate, requireAdmin, (req, res) => {
    const input = validate(createEventSchema, req.body);
    const event = eventService.create(input);
    res.status(201).json({
      event: {
        id: event.id,
        code: event.code,
        name: event.name,
        venue: event.venue,
        category: event.category,
        startsAt: event.startsAt,
        price: event.priceCents / 100,
        seatsAvailable: event.seatsAvailable,
      },
    });
  });

  return router;
}
