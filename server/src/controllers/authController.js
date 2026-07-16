import User from '../models/User.js';
import { ApiError } from '../utils/ApiError.js';
import { setAuthCookie, clearAuthCookie } from '../utils/token.js';

const publicUser = (user) => ({
  _id: user._id,
  name: user.name,
  email: user.email,
  createdAt: user.createdAt,
});

export async function register(req, res) {
  const { name, email, password } = req.body;

  // Pre-check for a friendly message; the unique index is the real guarantee and
  // catches the race, surfacing as 11000 -> 409 in errorHandler.
  if (await User.findOne({ email })) {
    throw new ApiError(409, 'Email already registered');
  }

  // .create() (not insertMany) so the pre-save hook hashes the password.
  const user = await User.create({ name, email, password });

  setAuthCookie(res, user._id);
  res.status(201).json({ user: publicUser(user) });
}

export async function login(req, res) {
  const { email, password } = req.body;

  // password is select:false, so it must be explicitly requested here.
  const user = await User.findOne({ email }).select('+password');

  // Identical message and status for "no such email" and "wrong password" —
  // a specific "email not found" would let anyone enumerate registered users.
  if (!user || !(await user.matchPassword(password))) {
    throw new ApiError(401, 'Invalid email or password');
  }

  setAuthCookie(res, user._id);
  res.json({ user: publicUser(user) });
}

export async function logout(req, res) {
  clearAuthCookie(res);
  // Honest limitation: a stateless JWT cannot be revoked server-side, so a token
  // copied before logout stays valid until it expires. Real revocation needs a
  // denylist or short-lived access tokens with refresh rotation.
  res.status(204).end();
}

export async function me(req, res) {
  res.json({ user: publicUser(req.user) });
}
