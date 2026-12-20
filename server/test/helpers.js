/**
 * test/helpers.js
 * -----------------------------------------------------------------------------
 * Purpose: shared setup for the API tests.
 *
 * The tests run against a real MongoDB, but an in-memory one that exists only for
 * the duration of the run (mongodb-memory-server). That gives real indexes and
 * real unique constraints, with nothing to install and no data left behind.
 */

const { MongoMemoryServer } = require('mongodb-memory-server');
const mongoose = require('mongoose');
const request = require('supertest');
const { createApp } = require('../src/app');

let mongoServer;

/** Start an in-memory MongoDB, connect Mongoose, and return the Express app. */
async function startTestApp() {
  mongoServer = await MongoMemoryServer.create();
  await mongoose.connect(mongoServer.getUri(), { dbName: 'jobtrack_test' });
  await mongoose.connection.db.dropDatabase();
  return createApp();
}

/** Disconnect and stop the in-memory database. */
async function stopTestApp() {
  await mongoose.disconnect();
  if (mongoServer) await mongoServer.stop();
}

/** Wipe all collections between tests inside one file. */
async function clearDatabase() {
  const collections = await mongoose.connection.db.collections();
  for (const collection of collections) await collection.deleteMany({});
}

const validUser = { fullName: 'Test User', email: 'test.user@example.com', password: 'Password123' };

/** Register a user through the API and return { token, user, agent }. */
async function registerUser(app, overrides = {}) {
  const body = { ...validUser, ...overrides };
  const response = await request(app).post('/api/auth/register').send(body);
  if (response.status !== 201) {
    throw new Error(`registerUser failed: ${response.status} ${JSON.stringify(response.body)}`);
  }
  return { token: response.body.token, user: response.body.user, agent: request(app) };
}

/** An Authorization header value for a token. */
function auth(token) {
  return { Authorization: `Bearer ${token}` };
}

/** A valid application body; tests override what they care about. */
const validApplication = {
  company: 'Infosys',
  role: 'Backend Engineer',
  location: 'Hyderabad',
  link: 'https://careers.example.com/job/1',
  appliedOn: '2026-12-01',
  status: 'applied',
  notes: 'Referred by a friend.',
};

module.exports = { startTestApp, stopTestApp, clearDatabase, registerUser, auth, validUser, validApplication };
