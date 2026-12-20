/**
 * lib/validate.js
 * -----------------------------------------------------------------------------
 * Purpose: the few validation helpers the routes share, each one throwing a
 * 400 with a message next to the field that is wrong.
 *
 * Every helper takes the value, the field name the client sent, and options.
 */

const { badRequest } = require('./errors');

/** A required, trimmed string with a length range. */
function requiredString(value, field, { min = 1, max = 200, label = field } = {}) {
  if (typeof value !== 'string' || value.trim().length === 0) {
    throw badRequest(`${label} is required.`, { [field]: `${label} is required.` });
  }
  const trimmed = value.trim();
  if (trimmed.length < min) {
    throw badRequest(`${label} must be at least ${min} characters.`, { [field]: `At least ${min} characters.` });
  }
  if (trimmed.length > max) {
    throw badRequest(`${label} must be at most ${max} characters.`, { [field]: `At most ${max} characters.` });
  }
  return trimmed;
}

/** An optional string: empty and null both become null. */
function optionalString(value, field, { max = 500, label = field } = {}) {
  if (value === undefined || value === null || value === '') return null;
  if (typeof value !== 'string') {
    throw badRequest(`${label} must be text.`, { [field]: 'Must be text.' });
  }
  const trimmed = value.trim();
  if (trimmed.length > max) {
    throw badRequest(`${label} must be at most ${max} characters.`, { [field]: `At most ${max} characters.` });
  }
  return trimmed.length ? trimmed : null;
}

/** An email address, lowercased so the same address always matches. */
function requiredEmail(value) {
  if (typeof value !== 'string' || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim())) {
    throw badRequest('Enter a valid email address.', { email: 'Enter a valid email address.' });
  }
  return value.trim().toLowerCase();
}

/** A password with at least 8 characters, one letter and one number. */
function requiredPassword(value, field = 'password') {
  if (typeof value !== 'string' || value.length < 8) {
    throw badRequest('Password must be at least 8 characters.', { [field]: 'At least 8 characters.' });
  }
  if (!/[A-Za-z]/.test(value) || !/\d/.test(value)) {
    throw badRequest('Password must include a letter and a number.', {
      [field]: 'Include at least one letter and one number.',
    });
  }
  if (value.length > 128) {
    throw badRequest('Password is too long.', { [field]: 'At most 128 characters.' });
  }
  return value;
}

/** One of a fixed set of values. */
function oneOf(value, field, allowed, label = field) {
  if (!allowed.includes(value)) {
    throw badRequest(`${label} must be one of: ${allowed.join(', ')}.`, {
      [field]: `Use one of: ${allowed.join(', ')}.`,
    });
  }
  return value;
}

/** A date as YYYY-MM-DD (the value an HTML date input sends), stored as a Date. */
function requiredDate(value, field, label = field) {
  const text = typeof value === 'string' ? value.trim() : '';
  if (!/^\d{4}-\d{2}-\d{2}$/.test(text)) {
    throw badRequest(`${label} must look like YYYY-MM-DD.`, { [field]: 'Use the date picker.' });
  }
  const date = new Date(`${text}T00:00:00.000Z`);
  if (Number.isNaN(date.getTime())) {
    throw badRequest(`${label} is not a real date.`, { [field]: 'Not a real date.' });
  }
  if (date.getTime() > Date.now() + 24 * 60 * 60 * 1000) {
    throw badRequest(`${label} cannot be in the future.`, { [field]: 'Cannot be in the future.' });
  }
  return date;
}

/** An optional link. A bare domain gets https:// so the browser can open it. */
function optionalLink(value, field = 'link') {
  if (value === undefined || value === null || value === '') return null;
  if (typeof value !== 'string') throw badRequest('Link must be text.', { [field]: 'Must be text.' });
  let text = value.trim();
  if (!text) return null;
  if (!/^https?:\/\//i.test(text)) text = `https://${text}`;
  try {
    const url = new URL(text);
    if (!url.hostname.includes('.')) throw new Error('no host');
  } catch {
    throw badRequest('That link does not look like a web address.', { [field]: 'Use a full web address.' });
  }
  if (text.length > 500) throw badRequest('That link is too long.', { [field]: 'At most 500 characters.' });
  return text;
}

module.exports = { requiredString, optionalString, requiredEmail, requiredPassword, oneOf, requiredDate, optionalLink };
