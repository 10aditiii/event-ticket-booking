import type { ErrorRequestHandler } from 'express';
import { AppError } from '../errors/app-error';

/** True for the SyntaxError express.json() throws when a body is not valid JSON. */
function isJsonParseError(error: unknown): boolean {
  return (error as { type?: string } | null)?.type === 'entity.parse.failed';
}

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

  if (isJsonParseError(error)) {
    res.status(400).json({ error: 'Request body must be valid JSON' });
    return;
  }

  // Anything else is a bug we didn't expect: log it, but never leak internals to the client.
  console.error(error);
  res.status(500).json({ error: 'Internal server error' });
};
