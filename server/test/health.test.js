/**
 * test/health.test.js
 * -----------------------------------------------------------------------------
 * Purpose: the health endpoint reports the database state, and an unknown API
 * path answers with JSON rather than the HTML app.
 */

const { test, before, after, describe } = require('node:test');
const assert = require('node:assert/strict');
const request = require('supertest');
const { startTestApp, stopTestApp } = require('./helpers');

let app;

before(async () => {
  app = await startTestApp();
});
after(async () => {
  await stopTestApp();
});

describe('health', () => {
  test('reports ok while the database is connected', async () => {
    const response = await request(app).get('/api/health');
    assert.equal(response.status, 200);
    assert.equal(response.body.status, 'ok');
    assert.equal(response.body.database, 'connected');
  });

  test('an unknown API path is a JSON 404', async () => {
    const response = await request(app).get('/api/nope');
    assert.equal(response.status, 404);
    assert.equal(response.body.error.code, 'route_not_found');
  });
});
