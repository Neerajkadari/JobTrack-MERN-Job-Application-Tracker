/**
 * app.js
 * -----------------------------------------------------------------------------
 * Purpose: build the Express application. Routes, middleware and the static
 * React build are wired here; index.js only starts the server.
 *
 * Kept separate so the tests can import the app without opening a port.
 */

const express = require('express');
const cors = require('cors');
const path = require('path');

const config = require('./config');
const authRoutes = require('./routes/auth');
const applicationRoutes = require('./routes/applications');
const healthRoutes = require('./routes/health');
const { notFoundHandler, errorHandler } = require('./middleware/errors');

function createApp() {
  const app = express();

  // 1. Behind Render's proxy, so req.ip and secure cookies behave.
  app.set('trust proxy', 1);

  // 2. Read JSON bodies, and allow the React dev server to call the API.
  app.use(express.json({ limit: '100kb' }));
  app.use(
    cors({
      origin: config.isProduction ? true : config.clientOrigin,
      methods: ['GET', 'POST', 'PATCH', 'DELETE', 'OPTIONS'],
      allowedHeaders: ['Content-Type', 'Authorization'],
    })
  );

  // 3. A one-line request log in development. Render keeps its own logs.
  if (!config.isProduction) {
    app.use((req, res, next) => {
      const startedAt = Date.now();
      res.on('finish', () => {
        console.log(`[api] ${req.method} ${req.originalUrl} ${res.statusCode} ${Date.now() - startedAt}ms`);
      });
      next();
    });
  }

  // 4. Routes.
  app.use('/api/health', healthRoutes);
  app.use('/api/auth', authRoutes);
  app.use('/api/applications', applicationRoutes);

  // 5. Anything else under /api is a JSON 404, never the HTML app.
  app.use('/api', notFoundHandler);

  // 6. In production Express also serves the built React files, so the whole app
  //    is one service and one URL.
  if (config.isProduction) {
    app.use(express.static(config.clientDist, { maxAge: '1h', index: false }));
    app.get('*', (req, res, next) => {
      if (req.path.startsWith('/api/')) return next();
      return res.sendFile(path.join(config.clientDist, 'index.html'));
    });
  }

  // 7. Errors last, so every thrown error reaches one place.
  app.use(errorHandler);

  return app;
}

module.exports = { createApp, CLIENT_DIST: config.clientDist };
