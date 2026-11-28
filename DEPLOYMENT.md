# Deploy frontend to Vercel and API to Render

This repository is configured for a split deployment: the React app is hosted by Vercel and the Express API by Render.

## 1. Push this project to GitHub

The current workspace has no Git repository or remote configured. Create a GitHub repository, initialize Git in this project, commit the app and deployment files, then push it. Do not commit either `.env` file; they contain private credentials.

## 2. Deploy the API on Render

Create a Render **Blueprint** using this repository and `render.yaml`, or create a Web Service with:

- Root directory: `Backend`
- Build command: `npm install`
- Start command: `npm start`
- Health check path: `/health`

Set these environment variables in Render using your own values:

- `MONGO_URI`
- `JWT_SECRET` (use a long, random secret)
- `GOOGLE_CLIENT_ID`
- `GOOGLE_CLIENT_SECRET`
- `GOOGLE_REFRESH_TOKEN`
- `GOOGLE_USER`
- `NODE_ENV=production`
- `CORS_ORIGINS=https://YOUR-VERCEL-DOMAIN.vercel.app`

After deployment, verify `https://YOUR-RENDER-SERVICE.onrender.com/health` returns `{ "status": "ok" }`.

## 3. Deploy the frontend on Vercel

Import the same GitHub repository into Vercel. `vercel.json` builds `frontend` and serves its SPA routes. Add this Vercel environment variable before deploying:

- `VITE_API_URL=https://YOUR-RENDER-SERVICE.onrender.com/api`

Add every production Vercel domain (including any custom domain) to Render's `CORS_ORIGINS`, comma-separated. Redeploy both services after changing environment values.

The API uses credentialed CORS and secure cross-site refresh cookies in production. The frontend keeps access tokens in browser storage, so use HTTPS for deployed URLs.
