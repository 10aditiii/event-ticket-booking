import type { RequestHandler } from 'express';
import { NotFoundError } from '../errors/app-error';

/** Catches any request no router answered and turns it into a JSON 404. */
export const notFound: RequestHandler = () => {
  throw new NotFoundError('Route not found');
};
