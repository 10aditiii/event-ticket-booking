/** One problem with one field of the request, e.g. { field: 'email', message: '...' }. */
export interface FieldError {
  field: string;
  message: string;
}

/**
 * Base class for every *expected* error in the app.
 * Each subclass knows which HTTP status it maps to, so services can
 * throw meaningful errors without knowing anything about HTTP responses.
 */
export class AppError extends Error {
  constructor(
    public readonly statusCode: number,
    message: string,
    public readonly details?: FieldError[],
  ) {
    super(message);
    this.name = new.target.name; // e.g. "ConflictError" in logs
  }
}

/** 400: the request body/query is malformed or breaks a validation rule. */
export class ValidationError extends AppError {
  constructor(details: FieldError[]) {
    super(400, 'Validation failed', details);
  }
}

/** 409: the request conflicts with existing data (e.g. duplicate email). */
export class ConflictError extends AppError {
  constructor(message: string) {
    super(409, message);
  }
}

/** 401: the caller is not authenticated (no/invalid token, wrong credentials). */
export class UnauthorizedError extends AppError {
  constructor(message: string) {
    super(401, message);
  }
}

/** 403: the caller is authenticated but not allowed to do this. */
export class ForbiddenError extends AppError {
  constructor(message: string) {
    super(403, message);
  }
}

/** 404: the thing the request refers to does not exist. */
export class NotFoundError extends AppError {
  constructor(message: string) {
    super(404, message);
  }
}
