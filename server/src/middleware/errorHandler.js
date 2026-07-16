import { ApiError } from '../utils/ApiError.js';
import { isProd } from '../config/env.js';

export function notFound(req, res, next) {
  next(new ApiError(404, `Route not found: ${req.method} ${req.originalUrl}`));
}

/**
 * Every response leaves through here in the shape { error: { message, details? } },
 * which is what lets every catch block on the client be `catch (e) => setError(e.message)`.
 */
// eslint-disable-next-line no-unused-vars -- Express identifies error middleware by arity
export function errorHandler(err, req, res, next) {
  let status = 500;
  let message = 'Something went wrong';
  let details;

  if (err instanceof ApiError) {
    status = err.status;
    message = err.message;
    details = err.details;
  } else if (err.name === 'CastError') {
    // e.g. GET /api/products/abc — not a valid ObjectId
    status = 400;
    message = 'Invalid id';
  } else if (err.code === 11000) {
    // Unique index violation. The database enforces this, which is race-safe in
    // a way an app-level "does this email exist?" check is not.
    status = 409;
    const field = Object.keys(err.keyPattern ?? {})[0];
    message = field === 'email' ? 'Email already registered' : 'Duplicate value';
  } else if (err.name === 'ValidationError') {
    status = 400;
    message = 'Validation failed';
    details = Object.values(err.errors ?? {}).map((e) => ({ path: e.path, message: e.message }));
  } else if (err.name === 'JsonWebTokenError') {
    status = 401;
    message = 'Invalid token';
  } else if (err.name === 'TokenExpiredError') {
    status = 401;
    message = 'Session expired';
  }

  if (status >= 500) {
    console.error(`[${req.method} ${req.originalUrl}]`, err);
  }

  const body = { error: { message } };
  if (details) body.error.details = details;
  if (!isProd && status >= 500) body.error.stack = err.stack;

  res.status(status).json(body);
}
