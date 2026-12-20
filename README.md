# JobTrack

A small job application tracker: sign up, add the jobs you applied to, move them through the stages, and see at a glance how many are waiting where.

MERN: **MongoDB** for storage, **Express** for the API, **React** for the front end, **Node** to run it. Login is a JWT; every application belongs to one account and nobody else can see it.

- Live: **https://jobtrack-6ts4.onrender.com** (sign in with the demo account below, or create your own)
- API health: `https://jobtrack-6ts4.onrender.com/api/health`
- Demo login: `demo@jobtrack.demo` / `Demo1234`

## What it does

| You can | Where |
|---|---|
| Create an account, or sign in | `/register`, `/login` |
| Add an application: company, role, location, link, date applied, status, notes | button on the main page |
| See all your applications, newest application date first | `/` |
| Filter by status (click a summary box) and search by company or role | `/` |
| Change a status straight from the row | status dropdown in each row |
| Edit any field, or delete an application | Edit / Delete in each row |
| See how many applications sit in each status | the five summary boxes |

Statuses: `applied`, `interview`, `offer`, `rejected`, `withdrawn`.

Rules the API enforces:

- An application belongs to the account that created it. Every query filters by the signed-in user, and another account's id answers 404, so the API never confirms that a record exists for someone else.
- The password is stored only as a bcrypt hash. Sign-in says "Incorrect email or password" for both a wrong password and an unknown email.
- Every field is validated on the server: company and role are required, the date must be a real date and not in the future, the status must be one of the five, and a link without `https://` gets one added.
- An empty edit is a 400, not a silent no-op.

## Stack

| Layer | Choice | Why |
|---|---|---|
| Database | MongoDB + Mongoose | One document per application, and the schema still validates every field. |
| API | Node + Express | Plain REST routes, one error shape, JWT middleware. |
| Front end | React + React Router (Vite) | Three pages, one fetch wrapper, no state library. |
| Auth | JWT in the `Authorization` header | Stateless: the server keeps no session table. |
| Hosting | Render + MongoDB Atlas free tier | One URL for the app, a free M0 cluster for the data. |

## Run it locally

You need Node 18+ and a MongoDB you can connect to (a local `mongod`, or a free Atlas cluster).

```bash
git clone <this repo> && cd jobtrack
npm run install:all                       # installs server and client dependencies
cp .env.example server/.env               # then set MONGODB_URI and JWT_SECRET

# terminal 1 - the API on http://localhost:8080
npm run dev:server

# terminal 2 - the React dev server on http://localhost:5173
npm run dev:client
```

The Vite dev server proxies `/api` to port 8080, so the front end calls the API on the same origin it is served from.

To run it the way the deployment does - one process, one port, serving the built React files:

```bash
npm run build
NODE_ENV=production npm start             # http://localhost:8080
```

`npm run build` installs both folders with `--include=dev`, so it works even when `NODE_ENV=production` is already set (Render sets it during the build, and plain `npm install` would then skip Vite).

## Tests

```bash
npm test
```

21 API tests with Node's built-in test runner and supertest, against a real MongoDB that exists only for the run (mongodb-memory-server). They cover sign-up, sign-in, the token, adding and validating an application, listing and filtering, the summary counts, editing, deleting, and the rule that one account cannot touch another's applications.

There is also a browser check that walks the whole flow - sign up, add, edit, status change, filter, search, delete, sign out, demo login - against the production build:

```bash
npm run build                              # build the React app
node server/test/e2e-server.js             # serves the app on port 4200 with an in-memory database
node scripts/browser-check.js              # drives it and writes screenshots
```

The browser check needs Playwright, which is not a project dependency: `npm install --no-save @playwright/test && npx playwright install chromium` once.

## Project layout

```
jobtrack/
├── server/                     Express API
│   ├── src/
│   │   ├── index.js            entry point: connect, seed, listen
│   │   ├── app.js              middleware, routes, static React build
│   │   ├── config.js           every environment variable in one place
│   │   ├── db.js               MongoDB connection with retries
│   │   ├── models/             User, Application
│   │   ├── routes/             auth, applications, health
│   │   ├── middleware/         auth (JWT), errors
│   │   ├── lib/                errors, validation, async wrapper
│   │   └── services/           seed (the demo account)
│   └── test/                   21 API tests + the local e2e server
├── client/                     React app (Vite)
│   └── src/
│       ├── pages/              Login, Register, Dashboard
│       ├── components/         ApplicationForm, StatusBadge
│       ├── api.js              the only place that calls fetch
│       ├── auth.jsx            who is signed in
│       └── styles.css          one plain stylesheet
├── docs/                       API reference, architecture notes, deployment
├── scripts/                    the browser check
└── .env.example                every setting, documented
```

## Deployment

Render runs one web service that serves both the API and the built React app; the data lives in MongoDB Atlas. The steps, including the exact Render settings and environment variables, are in [docs/DEPLOY.md](docs/DEPLOY.md).

## What it deliberately does not do

No email reminders, no attachments, no resume parsing, no sharing, no analytics. It is a tracker: five statuses, one list, private to the account. Everything in the codebase is meant to be small enough to read in an afternoon and explain line by line.
