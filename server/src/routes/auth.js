/**
 * routes/auth.js
 * -----------------------------------------------------------------------------
 * Purpose: sign up, sign in, and ask who am I.
 *
 *   POST /api/auth/register  { fullName, email, password } -> 201 { token, user }
 *   POST /api/auth/login     { email, password }           -> 200 { token, user }
 *   GET  /api/auth/me        (token)                       -> 200 { user }
 */

const express = require('express');
const bcrypt = require('bcryptjs');

const User = require('../models/User');
const { signToken, requireAuth } = require('../middleware/auth');
const asyncHandler = require('../lib/asyncHandler');
const { badRequest, unauthorized, conflict } = require('../lib/errors');
const v = require('../lib/validate');

const router = express.Router();

router.post(
  '/register',
  asyncHandler(async (req, res) => {
    const body = req.body || {};

    // 1. Validate every field, and say which one is wrong.
    const fullName = v.requiredString(body.fullName, 'fullName', { min: 2, max: 120, label: 'Full name' });
    const email = v.requiredEmail(body.email);
    const password = v.requiredPassword(body.password);

    // 2. Email is the login identity, so it must be unique.
    if (await User.exists({ email })) {
      throw conflict('An account with this email already exists.', { email: 'Already registered.' });
    }

    // 3. Hash the password. bcrypt adds its own salt, so two people with the
    //    same password still get different hashes.
    const passwordHash = await bcrypt.hash(password, 12);
    const user = await User.create({ fullName, email, passwordHash });

    // 4. Sign them in straight away: a new account with an empty list is the
    //    first thing they see, and one more form would only be friction.
    res.status(201).json({ token: signToken(user._id), user: user.toPublic() });
  })
);

router.post(
  '/login',
  asyncHandler(async (req, res) => {
    const email = v.requiredEmail(req.body?.email);
    const password = req.body?.password;
    if (typeof password !== 'string' || password.length === 0) {
      throw badRequest('Enter your password.', { password: 'Enter your password.' });
    }

    const user = await User.findOne({ email });

    // The same message for an unknown email and a wrong password, so the reply
    // does not reveal which addresses have accounts.
    if (!user || !(await bcrypt.compare(password, user.passwordHash))) {
      throw unauthorized('Incorrect email or password.');
    }

    res.json({ token: signToken(user._id), user: user.toPublic() });
  })
);

router.get(
  '/me',
  requireAuth,
  asyncHandler(async (req, res) => {
    res.json({ user: req.user.toPublic() });
  })
);

module.exports = router;
