/**
 * models/User.js
 * -----------------------------------------------------------------------------
 * Purpose: one person's account. Email is the login identity; the password is
 * stored only as a bcrypt hash.
 */

const mongoose = require('mongoose');

const userSchema = new mongoose.Schema(
  {
    fullName: { type: String, required: true, trim: true, maxlength: 120 },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true, maxlength: 200 },
    passwordHash: { type: String, required: true },
  },
  { timestamps: true }
);

/** The user as the client may see them: never the hash. */
userSchema.methods.toPublic = function toPublic() {
  return {
    id: this._id.toString(),
    fullName: this.fullName,
    email: this.email,
    createdAt: this.createdAt.toISOString(),
  };
};

module.exports = mongoose.model('User', userSchema);
