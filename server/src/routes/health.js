/**
 * routes/health.js
 * -----------------------------------------------------------------------------
 * Purpose: one endpoint a host (or a person) can call to see that the app and its
 * database are up.
 */

const express = require('express');
const mongoose = require('mongoose');
const { isConnected } = require('../db');

const router = express.Router();

router.get('/', (req, res) => {
  const connected = isConnected();
  res.status(connected ? 200 : 503).json({
    status: connected ? 'ok' : 'degraded',
    database: connected ? 'connected' : mongoose.connection.readyState === 2 ? 'connecting' : 'disconnected',
    uptimeSeconds: Math.round(process.uptime()),
    time: new Date().toISOString(),
  });
});

module.exports = router;
