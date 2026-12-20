/**
 * middleware/auth.js
 * -----------------------------------------------------------------------------
 * Purpose: prove who is calling, and hand the route the user document.
 *
 * The token is a signed JWT holding the user id. The user is re-read from the
 * database on every request, so an account that no longer exists cannot keep
 * using an old token.
 */

const jwt = require('jsonwebtoken');
const config = require('../config');
const User = require('../models/User');
const { unauthorized } = require('../lib/errors');
const asyncHandler = require('../lib/asyncHandler');

/** Sign a token for a user id. */
function signToken(userId) {
  return jwt.sign({ sub: userId.toString() }, config.jwtSecret, { expiresIn: config.jwtExpiresIn });
}

/** Require a valid `Authorization: Bearer <token>` header. */
const requireAuth = asyncHandler(async (req, res, next) => {
  const header = req.headers.authorization || '';
  const [scheme, token] = header.split(' ');
  if (scheme !== 'Bearer' || !token) {
    throw unauthorized('Sign in to continue.');
  }

  let payload;
  try {
    payload = jwt.verify(token, config.jwtSecret);
  } catch {
    throw unauthorized('Your session has expired. Sign in again.');
  }

  const user = await User.findById(payload.sub);
  if (!user) throw unauthorized('That account no longer exists.');

  req.user = user;
  next();
});

module.exports = { requireAuth, signToken };
