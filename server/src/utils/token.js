import jwt from 'jsonwebtoken';
import { config, isProd } from '../config/env.js';

export const TOKEN_COOKIE = 'token';

/**
 * The JWT carries only `sub`. No email, no name — if the token is ever
 * intercepted it reveals nothing but an opaque id.
 */
export function signToken(userId) {
  return jwt.sign({ sub: String(userId) }, config.JWT_SECRET, {
    algorithm: 'HS256',
    expiresIn: config.JWT_EXPIRES,
  });
}

export function verifyToken(token) {
  return jwt.verify(token, config.JWT_SECRET, { algorithms: ['HS256'] });
}

/**
 * Single source of truth. res.clearCookie() must receive the same
 * path/sameSite/secure/httpOnly values it was set with, or the browser keeps
 * the cookie and logout silently does nothing.
 */
export function cookieOptions() {
  return {
    httpOnly: true,
    sameSite: 'lax',
    secure: isProd, // no HTTPS on localhost, so only enforce in production
    path: '/',
    maxAge: 7 * 24 * 60 * 60 * 1000, // matches JWT_EXPIRES=7d so both die together
  };
}

export function setAuthCookie(res, userId) {
  res.cookie(TOKEN_COOKIE, signToken(userId), cookieOptions());
}

export function clearAuthCookie(res) {
  const { maxAge, ...opts } = cookieOptions();
  res.clearCookie(TOKEN_COOKIE, opts);
}
