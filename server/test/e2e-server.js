/**
 * test/e2e-server.js
 * -----------------------------------------------------------------------------
 * Purpose: run the whole app for a local check, with nothing permanent.
 *
 *   - MongoDB is an in-memory instance, so nothing is written to a real database.
 *   - NODE_ENV is production, the only mode where Express also serves client/dist,
 *     so the check drives the same build the deployment serves.
 *   - The demo account is seeded, so there is something to look at.
 *
 * Start it with: node test/e2e-server.js   (port 4200 by default)
 */

const { MongoMemoryServer } = require('mongodb-memory-server');

const PORT = Number(process.env.E2E_PORT || 4200);

async function main() {
  // Every setting must be in place before config.js is first required.
  process.env.NODE_ENV = 'production';
  process.env.PORT = String(PORT);
  process.env.MONGODB_DB = 'jobtrack_e2e';
  process.env.SEED_DEMO = 'true';
  process.env.JWT_SECRET = 'local-check-only-secret-4f1c8a2d6b9e3f7a0c5d8e2b6f9a1c4d';

  const mongo = await MongoMemoryServer.create();
  process.env.MONGODB_URI = mongo.getUri('jobtrack_e2e');

  const { connect } = require('../src/db');
  await connect();

  const { seedDemo } = require('../src/services/seed');
  await seedDemo();

  const { createApp } = require('../src/app');
  const app = createApp();
  app.listen(PORT, () => console.log(`[e2e] JobTrack on http://127.0.0.1:${PORT}`));
}

main().catch((error) => {
  console.error('[e2e] failed:', error);
  process.exit(1);
});
