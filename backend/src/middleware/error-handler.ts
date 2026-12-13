import type { ErrorRequestHandler } from 'express';
import { AppError } from '../errors/app-error';

/**
 * The single place where errors become HTTP responses.
 * Express recognises error-handling middleware by its FOUR parameters,
 * so `_next` must stay even though we don't use it.
 */
export const errorHandler: ErrorRequestHandler = (error, _req, res, _next) => {
  if (error instanceof AppError) {
    res.status(error.statusCode).json({
      error: error.message,
      ...(error.details && { details: error.details }),
    });
    return;
  }

  // Anything else is a bug we didn't expect: log it, but never leak internals to the client.
  console.error(error);
  res.status(500).json({ error: 'Internal server error' });
};
