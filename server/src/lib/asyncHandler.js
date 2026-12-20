/**
 * lib/asyncHandler.js
 * -----------------------------------------------------------------------------
 * Purpose: pass a rejected promise to Express's error handler.
 *
 * Express 4 does not catch an error thrown inside an async route, so without
 * this the request would hang. Wrapping the handler is the smallest fix.
 */
module.exports = function asyncHandler(handler) {
  return function wrapped(req, res, next) {
    Promise.resolve(handler(req, res, next)).catch(next);
  };
};
