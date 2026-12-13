import type { z } from 'zod';
import { ValidationError } from '../errors/app-error';

/**
 * Checks `data` against a zod schema.
 * Returns the cleaned, correctly-typed data, or throws a ValidationError
 * listing every field that is wrong.
 */
export function validate<T extends z.ZodType>(schema: T, data: unknown): z.infer<T> {
  const result = schema.safeParse(data);

  if (!result.success) {
    throw new ValidationError(
      result.error.issues.map((issue) => ({
        field: issue.path.join('.'),
        message: issue.message,
      })),
    );
  }

  return result.data;
}
