/**
 * routes/applications.js
 * -----------------------------------------------------------------------------
 * Purpose: everything a signed-in person can do with their own applications.
 *
 *   GET    /api/applications?status=&q=&sort=   list, filtered and sorted
 *   GET    /api/applications/summary            counts per status
 *   POST   /api/applications                    add one
 *   GET    /api/applications/:id                one application
 *   PATCH  /api/applications/:id                edit one, including its status
 *   DELETE /api/applications/:id                remove one
 *
 * Every query filters by req.user._id, so one account can never touch another's
 * list. /summary is registered before /:id so it is not read as an id.
 */

const express = require('express');
const mongoose = require('mongoose');

const Application = require('../models/Application');
const { STATUSES } = require('../models/Application');
const { requireAuth } = require('../middleware/auth');
const asyncHandler = require('../lib/asyncHandler');
const { badRequest, notFound } = require('../lib/errors');
const v = require('../lib/validate');

const router = express.Router();

// Everything below needs a signed-in user.
router.use(requireAuth);

/** Read the fields that create or update an application. */
function readFields(body, { partial = false } = {}) {
  const fields = {};

  const pick = (camel, label) => (body[camel] !== undefined ? body[camel] : undefined);

  const company = pick('company');
  if (company !== undefined || !partial) {
    fields.company = v.requiredString(company, 'company', { max: 120, label: 'Company' });
  }

  const role = pick('role');
  if (role !== undefined || !partial) {
    fields.role = v.requiredString(role, 'role', { max: 120, label: 'Role' });
  }

  if (body.location !== undefined) fields.location = v.optionalString(body.location, 'location', { max: 120, label: 'Location' });
  if (body.link !== undefined) fields.link = v.optionalLink(body.link);
  if (body.notes !== undefined) fields.notes = v.optionalString(body.notes, 'notes', { max: 2000, label: 'Notes' });

  if (body.appliedOn !== undefined || !partial) {
    fields.appliedOn = v.requiredDate(body.appliedOn, 'appliedOn', 'Date applied');
  }

  if (body.status !== undefined) {
    fields.status = v.oneOf(body.status, 'status', STATUSES, 'Status');
  }

  return fields;
}

/** Load one of the caller's applications, or 404. */
async function loadOwned(req) {
  const { id } = req.params;
  if (!mongoose.isValidObjectId(id)) throw badRequest('That application id is not valid.', { id: 'Invalid id.' });
  const application = await Application.findOne({ _id: id, user: req.user._id });
  // 404, not 403: the API does not confirm that someone else's record exists.
  if (!application) throw notFound('No application with that id.');
  return application;
}

/** GET /api/applications - the list, newest application date first. */
router.get(
  '/',
  asyncHandler(async (req, res) => {
    const filter = { user: req.user._id };

    // status=applied|interview|offer|rejected|withdrawn, or all
    if (req.query.status && req.query.status !== 'all') {
      filter.status = v.oneOf(req.query.status, 'status', STATUSES, 'Status');
    }

    // q searches company and role, case-insensitively.
    const search = typeof req.query.q === 'string' ? req.query.q.trim() : '';
    if (search) {
      const pattern = new RegExp(search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
      filter.$or = [{ company: pattern }, { role: pattern }];
    }

    // sort=applied (default, newest first), oldest, company, or updated.
    const sortBy = req.query.sort || 'applied';
    const sorts = {
      applied: { appliedOn: -1, createdAt: -1 },
      oldest: { appliedOn: 1, createdAt: 1 },
      company: { company: 1 },
      updated: { updatedAt: -1 },
    };
    if (!sorts[sortBy]) throw badRequest('Unknown sort. Use applied, oldest, company or updated.', { sort: 'Unknown sort.' });

    const applications = await Application.find(filter).sort(sorts[sortBy]);
    res.json({ items: applications.map((application) => application.toPublic()), total: applications.length });
  })
);

/** GET /api/applications/summary - how many applications sit in each status. */
router.get(
  '/summary',
  asyncHandler(async (req, res) => {
    // One aggregation counts every status in a single pass, including the ones
    // with no applications, so the page can show all five boxes.
    const rows = await Application.aggregate([
      { $match: { user: req.user._id } },
      { $group: { _id: '$status', count: { $sum: 1 } } },
    ]);

    const byStatus = Object.fromEntries(STATUSES.map((status) => [status, 0]));
    for (const row of rows) byStatus[row._id] = row.count;

    res.json({
      total: rows.reduce((sum, row) => sum + row.count, 0),
      byStatus,
      statuses: STATUSES,
    });
  })
);

/** POST /api/applications - add one. */
router.post(
  '/',
  asyncHandler(async (req, res) => {
    const fields = readFields(req.body || {});
    const application = await Application.create({ ...fields, user: req.user._id });
    res.status(201).json({ application: application.toPublic() });
  })
);

/** GET /api/applications/:id - one application. */
router.get(
  '/:id',
  asyncHandler(async (req, res) => {
    const application = await loadOwned(req);
    res.json({ application: application.toPublic() });
  })
);

/** PATCH /api/applications/:id - edit any field, including the status. */
router.patch(
  '/:id',
  asyncHandler(async (req, res) => {
    const application = await loadOwned(req);
    const fields = readFields(req.body || {}, { partial: true });

    // An empty edit is a mistake worth reporting, not a silent no-op.
    if (Object.keys(fields).length === 0) {
      throw badRequest('Nothing to update. Send at least one field.');
    }

    Object.assign(application, fields);
    await application.save();
    res.json({ application: application.toPublic() });
  })
);

/** DELETE /api/applications/:id - remove one. */
router.delete(
  '/:id',
  asyncHandler(async (req, res) => {
    const application = await loadOwned(req);
    await application.deleteOne();
    res.json({ message: 'Application deleted.', id: application._id.toString() });
  })
);

module.exports = router;
