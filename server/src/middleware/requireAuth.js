import User from '../models/User.js';
import { ApiError } from '../utils/ApiError.js';
import { verifyToken, TOKEN_COOKIE } from '../utils/token.js';

/**
 * Reads the JWT from the httpOnly cookie, verifies the SIGNATURE (not just
 * decodes the payload — a decoded-only check would accept any forged token),
 * then loads the user. `password` is excluded by the schema's select:false.
 */
export async function requireAuth(req, res, next) {
  const token = req.cookies?.[TOKEN_COOKIE];
  if (!token) return next(new ApiError(401, 'Not authenticated'));

  // jwt errors (invalid signature / expired) are translated by errorHandler.
  const payload = verifyToken(token);

  const user = await User.findById(payload.sub);
  // Token is valid but the account is gone — treat as unauthenticated.
  if (!user) return next(new ApiError(401, 'Not authenticated'));

  req.user = user;
  next();
}
