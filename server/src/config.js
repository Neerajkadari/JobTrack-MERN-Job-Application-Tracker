/**
 * config.js
 * -----------------------------------------------------------------------------
 * Purpose: read every environment variable once, in one place, with a sensible
 * default for local development.
 *
 * Everything else in the server imports this file instead of reading process.env
 * directly, so there is exactly one list of what the app needs to run.
 */

require('dotenv').config();
const path = require('path');

const isProduction = process.env.NODE_ENV === 'production';

module.exports = {
  isProduction,
  port: Number(process.env.PORT) || 8080,

  // The database. Atlas gives one string that includes the database name.
  mongoUri: process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/jobtrack',

  // Login tokens are signed with this. A random secret is generated when it is
  // missing so a local run works, but that also means every restart signs
  // everyone out. Production must set it.
  jwtSecret:
    process.env.JWT_SECRET ||
    (() => {
      console.warn('[config] JWT_SECRET is not set. Using a random secret for this process only.');
      return require('crypto').randomBytes(48).toString('hex');
    })(),
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',

  // The React dev server's address, allowed by CORS during development.
  clientOrigin: process.env.CLIENT_ORIGIN || 'http://localhost:5173',

  // Create the demo account with sample applications on startup.
  seedDemo: String(process.env.SEED_DEMO).toLowerCase() === 'true',

  // Where the built React files live, so one service can serve the whole app.
  clientDist: path.join(__dirname, '..', '..', 'client', 'dist'),
};
