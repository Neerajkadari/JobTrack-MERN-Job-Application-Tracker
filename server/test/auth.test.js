/**
 * test/auth.test.js
 * -----------------------------------------------------------------------------
 * Purpose: prove sign-up, sign-in and the token behave, including the cases that
 * must be refused.
 */

const { test, before, after, beforeEach, describe } = require('node:test');
const assert = require('node:assert/strict');
const request = require('supertest');
const { startTestApp, stopTestApp, clearDatabase, registerUser, auth } = require('./helpers');

let app;

before(async () => {
  app = await startTestApp();
});
after(async () => {
  await stopTestApp();
});
beforeEach(async () => {
  await clearDatabase();
});

describe('signing up', () => {
  test('creates an account and returns a token plus the user, never the hash', async () => {
    const response = await request(app)
      .post('/api/auth/register')
      .send({ fullName: 'Asha Verma', email: 'asha@example.com', password: 'Password123' });

    assert.equal(response.status, 201);
    assert.ok(response.body.token);
    assert.equal(response.body.user.email, 'asha@example.com');
    assert.equal(response.body.user.fullName, 'Asha Verma');
    assert.equal(response.body.user.passwordHash, undefined);

    // The token works straight away.
    const me = await request(app).get('/api/auth/me').set(auth(response.body.token));
    assert.equal(me.status, 200);
    assert.equal(me.body.user.email, 'asha@example.com');
  });

  test('refuses a duplicate email', async () => {
    await registerUser(app);
    const response = await request(app)
      .post('/api/auth/register')
      .send({ fullName: 'Someone Else', email: 'test.user@example.com', password: 'Password123' });
    assert.equal(response.status, 409);
    assert.equal(response.body.error.code, 'conflict');
  });

  test('refuses a weak password and a bad email with field messages', async () => {
    const weak = await request(app)
      .post('/api/auth/register')
      .send({ fullName: 'Weak Password', email: 'weak@example.com', password: 'short' });
    assert.equal(weak.status, 400);
    assert.ok(weak.body.error.fields.password);

    const badEmail = await request(app)
      .post('/api/auth/register')
      .send({ fullName: 'Bad Email', email: 'not-an-email', password: 'Password123' });
    assert.equal(badEmail.status, 400);
    assert.ok(badEmail.body.error.fields.email);
  });

  test('refuses an empty name', async () => {
    const response = await request(app)
      .post('/api/auth/register')
      .send({ fullName: '   ', email: 'blank@example.com', password: 'Password123' });
    assert.equal(response.status, 400);
    assert.ok(response.body.error.fields.fullName);
  });
});

describe('signing in', () => {
  test('accepts the right password and refuses the wrong one', async () => {
    await registerUser(app);

    const good = await request(app).post('/api/auth/login').send({ email: 'test.user@example.com', password: 'Password123' });
    assert.equal(good.status, 200);
    assert.ok(good.body.token);

    const bad = await request(app).post('/api/auth/login').send({ email: 'test.user@example.com', password: 'WrongPassword1' });
    assert.equal(bad.status, 401);
    // The same message as an unknown email, so the reply reveals nothing.
    assert.match(bad.body.error.message, /Incorrect email or password/);
  });

  test('refuses an email that has no account', async () => {
    const response = await request(app).post('/api/auth/login').send({ email: 'nobody@example.com', password: 'Password123' });
    assert.equal(response.status, 401);
    assert.match(response.body.error.message, /Incorrect email or password/);
  });

  test('rejects a missing or malformed token', async () => {
    assert.equal((await request(app).get('/api/auth/me')).status, 401);
    assert.equal((await request(app).get('/api/auth/me').set({ Authorization: 'Bearer nonsense' })).status, 401);
  });
});
