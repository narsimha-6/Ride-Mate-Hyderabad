# RideMate Hyderabad

RideMate Hyderabad is a MERN ride-sharing application for motorcycle trips within Hyderabad. Drivers can publish routes and manage passenger requests; passengers can search rides, request seats, and track booking status.

## Features

- Session-based registration, login, logout, profile updates, and password changes.
- Ride publishing, search/filter, publisher ride management, status tracking, and cancellation.
- Transactional booking acceptance/cancellation with seat accounting and duplicate-request protection.
- Optional pickup/destination pins on OpenStreetMap maps. Existing rides without coordinates continue to work.
- Persistent in-app notifications for booking and ride updates.
- Admin user search and reversible account activation/deactivation.
- Responsive layouts for mobile and desktop.

Two-wheeler passenger capacity is currently limited to one passenger, excluding the driver. Older rides default to the same capacity.

## Technology

- Frontend: React, Vite, React Router, Leaflet / React Leaflet, Tailwind CSS.
- Backend: Node.js, Express, Mongoose, MongoDB, `express-session`, `connect-mongo`.
- Maps: OpenStreetMap standard tiles with required attribution in the UI.

## Requirements

- Node.js 22 (Vite 8 requires a supported recent Node 22 release).
- npm.
- MongoDB Atlas or another MongoDB replica set; booking writes use transactions.
- Network access to OpenStreetMap tile servers for map tiles.

## Local setup (PowerShell)

1. Configure the backend:

   ```powershell
   Set-Location backend
   Copy-Item .env.example .env
   ```

   Set `MONGODB_URI` to your MongoDB connection string and replace
   `SESSION_SECRET` with a random secret. Keep `.env` private and never commit it.

2. Install and start the backend:

   ```powershell
   npm ci
   npm run dev
   ```

   The API listens on `http://localhost:5000` by default. `GET /api/health`
   returns its health status.

3. In a separate terminal, configure and start the frontend:

   ```powershell
   Set-Location frontend
   Copy-Item .env.example .env
   npm ci
   npm run dev
   ```

   Open `http://localhost:5173`.

### Environment variables

| Variable | Required | Purpose |
|---|---:|---|
| `MONGODB_URI` | Yes | MongoDB replica-set connection string. |
| `SESSION_SECRET` | Yes | Secret used to sign Express session cookies. Use a unique random value of at least 32 characters. |
| `SESSION_TTL_SECONDS` | No | Session lifetime and MongoDB TTL cleanup interval; defaults to `86400` (24 hours). |
| `TRUST_PROXY_HOPS` | No | Number of trusted reverse-proxy hops; defaults to `0` (trust none). Set this to match the real deployment topology. |
| `CLIENT_URL` | No | Exact frontend origin allowed by CORS; defaults to `http://localhost:5173`. Do not include a path or trailing slash. |
| `PORT` | No | Backend port; defaults to `5000`. |
| `NODE_ENV` | No | Set to `production` for deployment. This enables Secure session cookies and requires a persistent session store. |
| `VITE_API_BASE_URL` | No | Frontend API origin, without `/api`; defaults to `http://localhost:5000`. This is a Vite build-time variable. |

Use the same-site HTTPS frontend/API domains in production so the `SameSite=Lax`
session cookie is sent for authenticated requests. Configure `CLIENT_URL` to the
exact frontend origin and build the frontend with its API origin in
`VITE_API_BASE_URL`.

The password-change session-version check invalidates sessions created before
this update; users will need to sign in again once after upgrading.

## Administrator access

1. Register a normal account and confirm it can log in.
2. From the backend directory, promote that account using its registered email:

   ```powershell
   npm run admin:promote -- admin@example.com
   ```

   The script uses `MONGODB_URI` from `backend/.env`, changes only the account's
   role, and does not print connection details. Log in again after promotion.
   Administrator roles cannot be granted or changed through public API endpoints.

Admins can search accounts and activate/deactivate regular users. Deactivation
blocks new logins and invalidates their existing sessions on the next request.
Admin accounts cannot be deactivated from the dashboard.

## Tests and checks

From `backend`:

```powershell
npm test
```

The backend integration suite uses MongoDB transactions and isolated
`rmtest_...` databases. It cleans the records it creates but does not drop test
databases, so the configured MongoDB account does not need `dropDatabase`.

From `frontend`:

```powershell
npm run lint
npm run build
npx playwright install chromium
npm run test:e2e
```

Playwright tests cover browser booking/seat workflows, map pin selection,
notification status, admin account management, and mobile-sized layouts. The
test configuration uses the local API at `http://localhost:5000`.

## Deployment preparation

1. Deploy the API behind HTTPS and set `NODE_ENV=production`,
   `MONGODB_URI`, a strong `SESSION_SECRET`, `CLIENT_URL`, and `PORT`.
   Mongo-backed sessions use this existing Mongoose connection and are shared
   by all API instances; no separate session database URL is needed. Every
   instance must use the same `SESSION_SECRET` and session TTL settings.
2. Set `TRUST_PROXY_HOPS` to the actual number of trusted proxies between the
   client and the app. It defaults to `0`; do not increase it unless those
   proxy hops are controlled by your deployment. The TLS-terminating proxy
   must forward the original protocol so Secure cookies work.
3. Build the frontend with `VITE_API_BASE_URL` set to the HTTPS API origin.
   Configure the static host's SPA fallback so routes such as `/admin`,
   `/bookings`, and `/rides/:id` resolve to `index.html`.
4. Sessions expire after `SESSION_TTL_SECONDS` (24 hours by default).
   `connect-mongo` stores them in the `sessions` collection and MongoDB's TTL
   index removes expired records. Confirm the database user can create indexes
   and that the MongoDB deployment supports transactions for booking workflows.
   Configure backups, access restrictions, and monitoring.
5. Attribute OpenStreetMap tiles as required. The public tile service is not a
   guaranteed high-volume production tile host; select an appropriate provider
   if production traffic requires it.

Local development continues to use Express's in-memory session store unless a
Mongo-backed store is supplied. Production startup refuses to run without the
persistent store. Session cookies remain HTTP-only and SameSite=Lax; they are
Secure in production. Password-change session-version checks continue to
invalidate sessions across all API instances.
