/**
 * db.js
 * -----------------------------------------------------------------------------
 * Purpose: connect to MongoDB, and keep trying if the database is not ready yet.
 *
 * Atlas, and a free Render instance waking up, can both take a few seconds
 * before the first connection succeeds. Retrying with a short pause turns that
 * into a slow start instead of a crashed process.
 */

const mongoose = require('mongoose');
const config = require('./config');

const RETRIES = 10;
const PAUSE_MS = 3000;

/** Connect, retrying a fixed number of times before giving up. */
async function connect() {
  for (let attempt = 1; attempt <= RETRIES; attempt += 1) {
    try {
      await mongoose.connect(config.mongoUri, { serverSelectionTimeoutMS: 8000 });
      console.log('[db] connected to MongoDB');
      return mongoose.connection;
    } catch (error) {
      console.error(`[db] connection attempt ${attempt} failed: ${error.message}`);
      if (attempt === RETRIES) throw error;
      await new Promise((resolve) => setTimeout(resolve, PAUSE_MS));
    }
  }
  return mongoose.connection;
}

/** True when the database is connected, used by the health check. */
function isConnected() {
  return mongoose.connection.readyState === 1;
}

module.exports = { connect, isConnected };
