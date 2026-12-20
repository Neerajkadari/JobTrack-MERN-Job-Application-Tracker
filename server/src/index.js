/**
 * index.js
 * -----------------------------------------------------------------------------
 * Purpose: the entry point. Connect to MongoDB, optionally seed the demo account,
 * then start listening.
 */

const { createApp } = require('./app');
const { connect } = require('./db');
const config = require('./config');
const { seedDemo } = require('./services/seed');

async function main() {
  await connect();

  if (config.seedDemo) {
    try {
      await seedDemo();
    } catch (error) {
      // A seed failure must not stop the app: the API still works without it.
      console.error('[seed] failed:', error.message);
    }
  }

  const app = createApp();
  app.listen(config.port, () => {
    console.log(`[api] JobTrack listening on port ${config.port} (${config.isProduction ? 'production' : 'development'})`);
  });
}

main().catch((error) => {
  console.error('[startup] failed:', error);
  process.exit(1);
});
