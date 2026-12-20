/**
 * test/applications.test.js
 * -----------------------------------------------------------------------------
 * Purpose: the whole tracker: add, list, filter, edit, change status, delete, and
 * the rule that one account can never see another's applications.
 */

const { test, before, after, beforeEach, describe } = require('node:test');
const assert = require('node:assert/strict');
const request = require('supertest');
const { startTestApp, stopTestApp, clearDatabase, registerUser, auth, validApplication } = require('./helpers');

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

describe('adding an application', () => {
  test('saves it and returns it', async () => {
    const { token } = await registerUser(app);
    const response = await request(app).post('/api/applications').set(auth(token)).send(validApplication);

    assert.equal(response.status, 201);
    const saved = response.body.application;
    assert.equal(saved.company, 'Infosys');
    assert.equal(saved.role, 'Backend Engineer');
    assert.equal(saved.status, 'applied');
    assert.equal(saved.appliedOn, '2026-12-01');
    assert.ok(saved.id);
  });

  test('needs a company, a role and a date', async () => {
    const { token } = await registerUser(app);
    const noCompany = await request(app).post('/api/applications').set(auth(token)).send({ ...validApplication, company: '' });
    assert.equal(noCompany.status, 400);
    assert.ok(noCompany.body.error.fields.company);

    const noRole = await request(app).post('/api/applications').set(auth(token)).send({ ...validApplication, role: '' });
    assert.equal(noRole.status, 400);
    assert.ok(noRole.body.error.fields.role);

    const noDate = await request(app).post('/api/applications').set(auth(token)).send({ ...validApplication, appliedOn: undefined });
    assert.equal(noDate.status, 400);
    assert.ok(noDate.body.error.fields.appliedOn);
  });

  test('refuses an unknown status and a future date', async () => {
    const { token } = await registerUser(app);
    const badStatus = await request(app)
      .post('/api/applications')
      .set(auth(token))
      .send({ ...validApplication, status: 'hired' });
    assert.equal(badStatus.status, 400);
    assert.ok(badStatus.body.error.fields.status);

    const future = await request(app)
      .post('/api/applications')
      .set(auth(token))
      .send({ ...validApplication, appliedOn: '2999-01-01' });
    assert.equal(future.status, 400);
    assert.ok(future.body.error.fields.appliedOn);
  });

  test('adds https:// to a bare link, and accepts an empty one', async () => {
    const { token } = await registerUser(app);
    const bare = await request(app)
      .post('/api/applications')
      .set(auth(token))
      .send({ ...validApplication, link: 'example.com/jobs/2' });
    assert.equal(bare.status, 201);
    assert.equal(bare.body.application.link, 'https://example.com/jobs/2');

    const empty = await request(app)
      .post('/api/applications')
      .set(auth(token))
      .send({ ...validApplication, link: '' });
    assert.equal(empty.status, 201);
    assert.equal(empty.body.application.link, null);
  });
});

describe('listing and filtering', () => {
  test('lists newest application date first', async () => {
    const { token } = await registerUser(app);
    for (const [company, appliedOn] of [['Older Co', '2026-11-01'], ['Newer Co', '2026-12-05']]) {
      await request(app).post('/api/applications').set(auth(token)).send({ ...validApplication, company, appliedOn });
    }
    const response = await request(app).get('/api/applications').set(auth(token));
    assert.equal(response.status, 200);
    assert.equal(response.body.total, 2);
    assert.equal(response.body.items[0].company, 'Newer Co');
  });

  test('filters by status and searches company or role', async () => {
    const { token } = await registerUser(app);
    await request(app).post('/api/applications').set(auth(token)).send({ ...validApplication, company: 'Zoho', status: 'interview' });
    await request(app).post('/api/applications').set(auth(token)).send({ ...validApplication, company: 'Freshworks', status: 'applied' });

    const interviews = await request(app).get('/api/applications?status=interview').set(auth(token));
    assert.equal(interviews.body.total, 1);
    assert.equal(interviews.body.items[0].company, 'Zoho');

    const search = await request(app).get('/api/applications?q=fresh').set(auth(token));
    assert.equal(search.body.total, 1);
    assert.equal(search.body.items[0].company, 'Freshworks');

    const all = await request(app).get('/api/applications?status=all').set(auth(token));
    assert.equal(all.body.total, 2);
  });

  test('counts every status in the summary, including empty ones', async () => {
    const { token } = await registerUser(app);
    await request(app).post('/api/applications').set(auth(token)).send({ ...validApplication, status: 'applied' });
    await request(app).post('/api/applications').set(auth(token)).send({ ...validApplication, status: 'applied' });
    await request(app).post('/api/applications').set(auth(token)).send({ ...validApplication, status: 'offer' });

    const response = await request(app).get('/api/applications/summary').set(auth(token));
    assert.equal(response.status, 200);
    assert.equal(response.body.total, 3);
    assert.equal(response.body.byStatus.applied, 2);
    assert.equal(response.body.byStatus.offer, 1);
    assert.equal(response.body.byStatus.rejected, 0);
    assert.deepEqual(response.body.statuses, ['applied', 'interview', 'offer', 'rejected', 'withdrawn']);
  });
});

describe('editing and deleting', () => {
  test('edits the fields that were sent and leaves the rest alone', async () => {
    const { token } = await registerUser(app);
    const created = await request(app).post('/api/applications').set(auth(token)).send(validApplication);
    const id = created.body.application.id;

    const updated = await request(app)
      .patch(`/api/applications/${id}`)
      .set(auth(token))
      .send({ status: 'interview', notes: 'Call booked for Friday.' });

    assert.equal(updated.status, 200);
    assert.equal(updated.body.application.status, 'interview');
    assert.equal(updated.body.application.notes, 'Call booked for Friday.');
    // Untouched fields keep their values.
    assert.equal(updated.body.application.company, 'Infosys');
    assert.equal(updated.body.application.appliedOn, '2026-12-01');
  });

  test('refuses an empty edit and an unknown status', async () => {
    const { token } = await registerUser(app);
    const created = await request(app).post('/api/applications').set(auth(token)).send(validApplication);
    const id = created.body.application.id;

    assert.equal((await request(app).patch(`/api/applications/${id}`).set(auth(token)).send({})).status, 400);
    assert.equal((await request(app).patch(`/api/applications/${id}`).set(auth(token)).send({ status: 'hired' })).status, 400);
  });

  test('deletes one, and it is gone from the list', async () => {
    const { token } = await registerUser(app);
    const created = await request(app).post('/api/applications').set(auth(token)).send(validApplication);
    const id = created.body.application.id;

    const removed = await request(app).delete(`/api/applications/${id}`).set(auth(token));
    assert.equal(removed.status, 200);

    assert.equal((await request(app).get(`/api/applications/${id}`).set(auth(token))).status, 404);
    assert.equal((await request(app).get('/api/applications').set(auth(token))).body.total, 0);
  });
});

describe('one account cannot touch another', () => {
  test('a second account sees none of the first account applications', async () => {
    const first = await registerUser(app);
    const created = await request(app).post('/api/applications').set(auth(first.token)).send(validApplication);
    const id = created.body.application.id;

    const second = await registerUser(app, { email: 'second@example.com' });

    // 404, not 403: the API does not confirm that someone else's record exists.
    assert.equal((await request(app).get(`/api/applications/${id}`).set(auth(second.token))).status, 404);
    assert.equal((await request(app).patch(`/api/applications/${id}`).set(auth(second.token)).send({ status: 'offer' })).status, 404);
    assert.equal((await request(app).delete(`/api/applications/${id}`).set(auth(second.token))).status, 404);
    assert.equal((await request(app).get('/api/applications').set(auth(second.token))).body.total, 0);
  });

  test('every application route needs a token', async () => {
    assert.equal((await request(app).get('/api/applications')).status, 401);
    assert.equal((await request(app).post('/api/applications').send(validApplication)).status, 401);
    assert.equal((await request(app).get('/api/applications/summary')).status, 401);
  });
});
