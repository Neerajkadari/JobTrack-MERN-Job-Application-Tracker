# How JobTrack is put together

Three layers, one direction of travel: React calls the API, the API talks to MongoDB, MongoDB stores documents.

```
browser (React)
   |  fetch /api/... with Authorization: Bearer <token>
   v
Express  ->  routes  ->  Mongoose models  ->  MongoDB (Atlas)
   ^
   |  one JSON error shape on the way back
```

## The request path, end to end

1. **React** (`client/src/pages/Dashboard.jsx`) asks for the list and the counts with `api("/api/applications")` and `api("/api/applications/summary")`. `client/src/api.js` adds the token and turns a failed response into an `ApiError`.
2. **Express** (`server/src/app.js`) parses the JSON body, allows the dev server's origin, and hands the request to the router for `/api/applications`.
3. **`requireAuth`** (`server/src/middleware/auth.js`) verifies the JWT, reads the user from MongoDB, and attaches it to `req.user`. Without a valid token the request stops here with a 401.
4. **The route** (`server/src/routes/applications.js`) validates the input with the helpers in `server/src/lib/validate.js`, then queries Mongoose with `{ user: req.user._id }` in the filter. That filter is the whole privacy story: there is no path to another account's documents.
5. **Mongoose** (`server/src/models/Application.js`) validates the schema, writes the document, and `toPublic()` turns it into the JSON the client reads (dates as `YYYY-MM-DD`, ids as strings, no internal fields).
6. **The error middleware** (`server/src/middleware/errors.js`) turns anything thrown on the way into `{error: {message, code, fields}}`, so the client has one shape to handle.

## Why the pieces are where they are

- **`app.js` is separate from `index.js`.** `createApp()` returns the Express app without opening a port, which is what lets the tests import the app and call it with supertest.
- **One error type.** Routes throw `badRequest`, `unauthorized`, `notFound` or `conflict`; the middleware decides the status and the body. No route writes an error response by hand.
- **`asyncHandler`.** Express 4 does not catch a rejected promise, so an async route that throws would hang the request. The wrapper passes the rejection to the error handler.
- **The token is a JWT, and the user is re-read.** The token only carries the user id. Re-reading means a deleted account cannot keep a token alive, at the cost of one small query per request - fine at this size, and easy to explain.
- **`/summary` is registered before `/:id`.** Express matches in order; otherwise `summary` would be read as an id.
- **The status is an enum on the schema.** The database refuses anything outside the five values, so a bug in the route cannot invent a sixth status.
- **Counts come from one aggregation.** `$match` on the user, `$group` by status, then the route fills in the zeros for the statuses nobody is in, so the page always has five boxes.

## The data model

```
User                          Application
----                          -----------
_id            ObjectId      _id            ObjectId
fullName       string        user           ObjectId -> User
email          string unique company        string
passwordHash   string        role           string
createdAt      Date          location       string | null
updatedAt      Date          link           string | null
                             appliedOn      Date
                             status         enum(applied|interview|offer|rejected|withdrawn)
                             notes          string | null
                             createdAt      Date
                             updatedAt      Date
```

Indexes: `email` is unique (one account per address), and `{user: 1, appliedOn: -1}` matches the default list query exactly.

## What a real deployment does differently

This is deliberately small. At a larger size the obvious next steps are: pagination on the list, a refresh token alongside the short-lived access token, rate limiting on `/api/auth/login`, and a compound index on `{user, status}` once a single account has thousands of applications. None of them change the shape of the code, which is the point of keeping each layer plain.
