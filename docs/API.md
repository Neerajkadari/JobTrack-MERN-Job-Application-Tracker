# API reference

Base path: `/api`. Every response is JSON. Authenticated routes need `Authorization: Bearer <token>`.

## Errors

Every failure uses one shape:

```json
{ "error": { "message": "Company is required.", "code": "bad_request", "fields": { "company": "Company is required." } } }
```

`fields` is present when the problem is a specific input, so the form can show the message next to the right box.

| Status | `code` | When |
|---|---|---|
| 400 | `bad_request` | A field is missing, malformed, or an edit sent no fields |
| 401 | `unauthorized` | No token, a bad token, or a wrong email/password |
| 404 | `not_found` | No such application, or it belongs to another account |
| 409 | `conflict` | That email already has an account |
| 500 | `server_error` | A bug; the details are in the server log, not the response |

## Health

| Method | Path | Who | Returns |
|---|---|---|---|
| GET | `/api/health` | anyone | `{status, database, uptimeSeconds, time}`; 503 when MongoDB is not connected |

## Auth

| Method | Path | Body | Returns |
|---|---|---|---|
| POST | `/api/auth/register` | `{fullName, email, password}` | 201 `{token, user}` |
| POST | `/api/auth/login` | `{email, password}` | 200 `{token, user}` |
| GET | `/api/auth/me` | — (token) | `{user}` |

`user` is `{id, fullName, email, createdAt}`. The password hash is never returned.

`token` is a signed JWT holding the user id, valid for `JWT_EXPIRES_IN` (7 days by default). The user is re-read from the database on each request, so an account that no longer exists cannot keep using an old token.

## Applications

All of these need a token, and all of them only ever see the signed-in account's applications.

| Method | Path | Body / query | Returns |
|---|---|---|---|
| GET | `/api/applications` | `status` (one of the five, or `all`), `q` (company or role), `sort` (`applied` default, `oldest`, `company`, `updated`) | `{items, total}` |
| GET | `/api/applications/summary` | — | `{total, byStatus, statuses}` |
| POST | `/api/applications` | `{company, role, location?, link?, appliedOn, status?, notes?}` | 201 `{application}` |
| GET | `/api/applications/:id` | — | `{application}` |
| PATCH | `/api/applications/:id` | any of the fields above | `{application}` |
| DELETE | `/api/applications/:id` | — | `{message, id}` |

`application`:

```json
{
  "id": "6761f0c2a4b9c31f2c8d5e10",
  "company": "Infosys",
  "role": "Backend Engineer",
  "location": "Hyderabad",
  "link": "https://careers.example.com/job/1",
  "appliedOn": "2026-12-01",
  "status": "interview",
  "notes": "Two rounds done.",
  "createdAt": "2026-12-01T09:12:44.101Z",
  "updatedAt": "2026-12-05T18:03:02.552Z"
}
```

Field rules:

- `company`, `role`: required, 1 to 120 characters.
- `appliedOn`: required, `YYYY-MM-DD`, a real date, not in the future.
- `status`: one of `applied`, `interview`, `offer`, `rejected`, `withdrawn`; defaults to `applied`.
- `location`: optional, up to 120 characters.
- `link`: optional; `https://` is added when it is missing, and a value that is not a web address is refused.
- `notes`: optional, up to 2000 characters.

`summary.byStatus` always contains all five statuses, including the ones at zero, so the page can draw every box.

## Example

```bash
TOKEN=$(curl -s -X POST http://localhost:8080/api/auth/login \
  -H 'Content-Type: application/json' \
  -d '{"email":"demo@jobtrack.demo","password":"Demo1234"}' | jq -r .token)

curl -s -X POST http://localhost:8080/api/applications \
  -H "Authorization: Bearer $TOKEN" -H 'Content-Type: application/json' \
  -d '{"company":"Zoho","role":"Software Developer","appliedOn":"2026-12-10"}'

curl -s http://localhost:8080/api/applications/summary -H "Authorization: Bearer $TOKEN"
```
