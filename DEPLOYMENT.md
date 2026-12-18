# Deployment

InternConnect deploys as two services: the Vite client on Vercel and the Express API on Render. MongoDB must be hosted separately; the local `mongodb://127.0.0.1:27017/...` URL is only for development.

## Before publishing

- Rotate credentials that were ever placed in a tracked file or shared. Keep replacement MongoDB credentials and the Gemini key only in the backend host's secret environment settings.
- The backend skips demo account seeding when `NODE_ENV=production`. Create a production administrator through a deliberate, private provisioning procedure; do not enable the development seed accounts on a public deployment.
- The current resume and other upload handlers use local disk. Hosted filesystems can be ephemeral. Set up a private persistent volume or object storage before relying on resume uploads in production.

## MongoDB

Create a hosted MongoDB database and a dedicated database user. Restrict its network access according to the provider and backend host. Copy the application connection URI with the database name `internconnect`; do not commit it. The URI is set as `MONGODB_URI` on the backend host only.

## Backend on Render

The root `render.yaml` defines a Render Blueprint web service:

1. In Render, choose **New + → Blueprint** and connect this GitHub repository.
2. Render reads `render.yaml` and creates the `internconnect-api` service. Confirm the settings: root directory `server`, build command `npm install`, start command `npm start`, health check `/api/health`.
3. Set the prompted secret values: `MONGODB_URI`, `CLIENT_URL`, and `GEMINI_API_KEY`. `CLIENT_URL` can be set after the Vercel deployment; redeploy/restart the API after changing it.
4. Set `BOOTSTRAP_ADMIN_EMAIL` and a unique password of at least 16 characters. After the first successful startup creates the administrator, remove `BOOTSTRAP_ADMIN_EMAIL` and `BOOTSTRAP_ADMIN_PASSWORD` from the service environment and restart it. The bootstrap does nothing if an admin already exists.
5. The Blueprint generates separate JWT secrets and sets `NODE_ENV=production` and `GEMINI_MODEL=gemini-3.5-flash-lite`.
6. Deploy and wait until `/api/health` is healthy. Copy the service's HTTPS URL, such as `https://internconnect-api.onrender.com`.

Do not set the Gemini key as a Vercel variable. It is read only by the backend.

## Frontend on Vercel

The repository's root `vercel.json` builds the Vite application from `client/package.json` and routes client-side pages to the React app.

1. In Vercel, import the GitHub repository. Keep **Root Directory** set to the repository root so the existing root `vercel.json` is used.
2. Use the existing Vercel build configuration. If Vercel asks for framework/output overrides, use Vite, build command `npm run build --prefix client`, and output directory `client/dist` only if required by the Vercel project settings. Prefer the checked-in `vercel.json` configuration.
3. Add the environment variable `VITE_API_URL` with the backend URL plus `/api`, for example `https://internconnect-api.onrender.com/api`.
4. Deploy. Open the assigned Vercel domain and verify direct navigation to `/login` and `/register` works.
5. Set the backend's `CLIENT_URL` to the exact production Vercel origin (scheme and hostname, no path), then redeploy/restart the backend.

When using a custom Vercel domain, update `CLIENT_URL` to that exact origin. Preview deployments use different origins; they are not automatically allowed by the current single-origin CORS setting.

## Verify

- `https://<backend-host>/api/health` returns `{"status":"OK","message":"InternConnect API running"}`.
- The Vercel site loads and `/login` or `/register` can be refreshed directly.
- Register a test account, sign in, and verify student/company flows.
- Add a resume only after private persistent upload storage is configured.
- Test Gemini resume analysis using a rotated server-side API key.

Never commit `server/.env`, MongoDB credentials, JWT secrets, Gemini keys, uploaded resumes, or certificates. The repository ignores `.env` and `server/uploads/`.
