import { ApiError } from '../utils/ApiError.js';

/**
 * Parses `source` with a zod schema and writes the coerced result back, so
 * downstream code gets real numbers from query strings rather than "3".
 *
 * Express 5 makes req.query a read-only getter, so validated query values go to
 * req.validatedQuery instead of being assigned back onto req.query.
 */
export function validate(schema, source = 'body') {
  return (req, res, next) => {
    const result = schema.safeParse(req[source]);
    if (!result.success) {
      const details = result.error.issues.map((i) => ({
        path: i.path.join('.'),
        message: i.message,
      }));
      return next(new ApiError(400, 'Validation failed', details));
    }
    if (source === 'query') req.validatedQuery = result.data;
    else req[source] = result.data;
    next();
  };
}
