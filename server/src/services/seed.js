/**
 * services/seed.js
 * -----------------------------------------------------------------------------
 * Purpose: create one demo account with a handful of applications, so a fresh
 * deployment has something to look at. Runs only when SEED_DEMO=true, and never
 * overwrites an account that already exists.
 */

const bcrypt = require('bcryptjs');
const User = require('../models/User');
const Application = require('../models/Application');

const DEMO = { fullName: 'Demo User', email: 'demo@jobtrack.demo', password: 'Demo1234' };

/** Days ago as a YYYY-MM-DD string, so the sample data always looks recent. */
function daysAgo(days) {
  return new Date(Date.now() - days * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
}

const SAMPLE = [
  { company: 'Infosys', role: 'Backend Engineer', location: 'Hyderabad', status: 'interview', appliedOn: daysAgo(12), notes: 'Two rounds done; HR said next step is a panel.' },
  { company: 'Zoho', role: 'Software Developer', location: 'Chennai', status: 'applied', appliedOn: daysAgo(9) },
  { company: 'Freshworks', role: 'Full Stack Developer', location: 'Chennai (hybrid)', status: 'offer', appliedOn: daysAgo(21), notes: 'Offer received. Reply due next week.' },
  { company: 'TCS', role: 'Systems Engineer', location: 'Hyderabad', status: 'rejected', appliedOn: daysAgo(30) },
  { company: 'Razorpay', role: 'Frontend Engineer', location: 'Remote', status: 'applied', appliedOn: daysAgo(3), link: 'https://razorpay.com/jobs' },
];

/** Create the demo account and its applications if the account is missing. */
async function seedDemo() {
  const existing = await User.findOne({ email: DEMO.email });
  if (existing) {
    console.log('[seed] demo account already exists, leaving it alone');
    return;
  }

  const user = await User.create({
    fullName: DEMO.fullName,
    email: DEMO.email,
    passwordHash: await bcrypt.hash(DEMO.password, 12),
  });

  await Application.insertMany(SAMPLE.map((item) => ({ ...item, user: user._id })));
  console.log(`[seed] created ${DEMO.email} with ${SAMPLE.length} applications`);
}

module.exports = { seedDemo, DEMO };
