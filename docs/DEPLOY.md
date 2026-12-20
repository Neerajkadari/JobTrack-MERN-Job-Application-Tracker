# Deploying JobTrack

Two free services: **MongoDB Atlas** for the database and **Render** for the app. Render runs one web service that serves the API and the built React files, so there is one URL to share.

## 1. The database: MongoDB Atlas (free M0)

1. Create an account at https://www.mongodb.com/cloud/atlas/register and make a free **M0** cluster.
2. **Database Access** -> Add New Database User: a username and a strong password. Role: *Read and write to any database*.
3. **Network Access** -> Add IP Address -> **Allow access from anywhere** (`0.0.0.0/0`). Render's outbound addresses are not fixed on the free plan, so this is the practical choice; the password is what protects the data.
4. **Connect** -> *Drivers* -> copy the connection string and put the database name in it:

```
mongodb+srv://USER:PASSWORD@cluster0.xxxxx.mongodb.net/jobtrack?retryWrites=true&w=majority
```

Keep it for the next step. If the password contains `@`, `:` or `/`, URL-encode it (`@` becomes `%40`).

## 2. The app: Render (free web service)

1. New -> **Web Service**, connected to the GitHub repository.
2. Settings:
   - **Runtime**: Node
   - **Build Command**: `npm run build`
   - **Start Command**: `npm start`
   - **Instance type**: Free
   - **Health Check Path**: `/api/health`
3. Environment variables:

| Key | Value |
|---|---|
| `MONGODB_URI` | the Atlas connection string from step 1 |
| `JWT_SECRET` | a long random string: `node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"` |
| `JWT_EXPIRES_IN` | `7d` |
| `NODE_ENV` | `production` |
| `SEED_DEMO` | `true` to create the demo account and its five sample applications on first boot |

4. Create the service. The first build installs both folders (`npm run build` runs `install:all` then the Vite build) and the app starts on the port Render provides.

A free Render instance sleeps after a period with no traffic. The first request after that takes about a minute while it wakes; that is the host, not the app.

## 3. Check it

```bash
curl https://YOUR-SERVICE.onrender.com/api/health
# {"status":"ok","database":"connected",...}
```

Then open the URL, sign in with `demo@jobtrack.demo` / `Demo1234`, and add one application to confirm a write reaches Atlas.

## Notes

- `NODE_ENV=production` is what makes Express serve `client/dist` and fall back to `index.html` for React Router paths. Without it, only the API answers.
- The build command installs dependencies in both folders. `package-lock.json` files are committed so the build is reproducible.
- To change a setting later, edit it under Environment and save; Render restarts the service with the new values.
