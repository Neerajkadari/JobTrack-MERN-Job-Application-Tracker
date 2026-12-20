/**
 * models/Application.js
 * -----------------------------------------------------------------------------
 * Purpose: one job application: where he applied, for what, and where it stands.
 *
 * Every application belongs to exactly one user, and every query in the routes
 * filters by that user, so one account can never read another's list.
 */

const mongoose = require('mongoose');

// The five stages a tracker needs, and nothing more.
const STATUSES = ['applied', 'interview', 'offer', 'rejected', 'withdrawn'];

const applicationSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    company: { type: String, required: true, trim: true, maxlength: 120 },
    role: { type: String, required: true, trim: true, maxlength: 120 },
    location: { type: String, trim: true, maxlength: 120, default: null },
    link: { type: String, trim: true, maxlength: 500, default: null },
    appliedOn: { type: Date, required: true },
    status: { type: String, enum: STATUSES, default: 'applied', index: true },
    notes: { type: String, trim: true, maxlength: 2000, default: null },
  },
  { timestamps: true }
);

// The list is always "my applications, newest applied first", so index for it.
applicationSchema.index({ user: 1, appliedOn: -1 });

/** The shape the client reads: dates as YYYY-MM-DD, ids as strings. */
applicationSchema.methods.toPublic = function toPublic() {
  return {
    id: this._id.toString(),
    company: this.company,
    role: this.role,
    location: this.location,
    link: this.link,
    appliedOn: this.appliedOn.toISOString().slice(0, 10),
    status: this.status,
    notes: this.notes,
    createdAt: this.createdAt.toISOString(),
    updatedAt: this.updatedAt.toISOString(),
  };
};

module.exports = mongoose.model('Application', applicationSchema);
module.exports.STATUSES = STATUSES;
