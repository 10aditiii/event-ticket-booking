import request from 'supertest';
import type { Express } from 'express';
import { bearer } from './auth';

/** Books tickets through the real API and returns the response. */
export function bookTickets(app: Express, token: string, eventId: number, tickets: number) {
  return request(app)
    .post(`/api/events/${eventId}/book`)
    .set('Authorization', bearer(token))
    .send({ tickets });
}
