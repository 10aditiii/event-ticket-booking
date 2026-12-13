import { Router, type RequestHandler } from 'express';
import type { EventService } from './event.service';
import {
  addSeatsSchema,
  createEventSchema,
  searchEventsSchema,
  updateEventSchema,
} from './event.schemas';
import { validate } from '../validation/validate';
import { idParamSchema } from '../validation/fields';
import { requireAdmin } from '../middleware/require-admin';
import { toEventDto } from './event.types';

/** HTTP layer for /api/events. */
export function createEventRouter(eventService: EventService, authenticate: RequestHandler): Router {
  const router = Router();

  // Every event route needs a logged-in user, so authenticate once for the whole router.
  // Admin-only routes add requireAdmin on top.
  router.use(authenticate);

  // The plain list is simply a search with no filters.
  router.get('/', (_req, res) => {
    const events = eventService.search({});
    res.json({ events: events.map(toEventDto) });
  });

  router.get('/search', (req, res) => {
    const filters = validate(searchEventsSchema, req.query);
    const events = eventService.search(filters);
    res.json({ events: events.map(toEventDto) });
  });

  router.post('/', requireAdmin, (req, res) => {
    const input = validate(createEventSchema, req.body);
    const event = eventService.create(input);
    res.status(201).json({ event: toEventDto(event) });
  });

  router.put('/:id', requireAdmin, (req, res) => {
    const { id } = validate(idParamSchema, req.params);
    const changes = validate(updateEventSchema, req.body);
    const event = eventService.update(id, changes);
    res.json({ event: toEventDto(event) });
  });

  router.post('/:id/add-seats', requireAdmin, (req, res) => {
    const { id } = validate(idParamSchema, req.params);
    const { seats } = validate(addSeatsSchema, req.body);
    const event = eventService.addSeats(id, seats);
    res.json({ event: toEventDto(event) });
  });

  router.delete('/:id', requireAdmin, (req, res) => {
    const { id } = validate(idParamSchema, req.params);
    eventService.delete(id);
    res.status(204).end();
  });

  return router;
}
