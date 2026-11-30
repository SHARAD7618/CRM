# AI CRM

A lightweight CRM for keeping track of leads and the next conversation to have. The dashboard brings the essentials together: a clear view of the pipeline, quick search and status filters, follow-up dates, and an activity history for each lead. When you need to share your list, export the leads currently on screen to CSV right from the browser.

The project is built with React and Tailwind CSS on the frontend, and Node.js, Express, and MongoDB on the backend. It uses JavaScript throughout.

## What you can do

- Create an account, sign in, and manage a persistent session.
- Create, search, view, edit, and delete leads.
- Track lead status, priority, source, industry, contact details, and owner.
- Set a follow-up date and see a reminder badge in the leads list.
- Add timestamped activity notes to a lead and review them newest first.
- Filter the dashboard by status and export the matching leads to a UTF-8 CSV file.
- Use the dashboard on mobile or desktop with a dark, uncluttered interface.

## Tech stack

- **Frontend:** React, Vite, Tailwind CSS, Axios
- **Backend:** Node.js, Express, Mongoose
- **Database:** MongoDB
- **Authentication:** JWT access tokens with refresh-token sessions

## Project layout

```text
.
â”œâ”€â”€ Backend/
â”‚   â”œâ”€â”€ server.js
â”‚   â””â”€â”€ src/
â”‚       â”œâ”€â”€ config/          # Environment and MongoDB connection
â”‚       â”œâ”€â”€ controllers/     # Authentication and lead actions
â”‚       â”œâ”€â”€ middlewares/     # Authentication middleware
â”‚       â”œâ”€â”€ models/          # User, session, and lead schemas
â”‚       â””â”€â”€ routes/          # Express API routes
â”œâ”€â”€ frontend/
â”‚   â””â”€â”€ src/
â”‚       â”œâ”€â”€ pages/           # Login, registration, and dashboard
â”‚       â”œâ”€â”€ services/        # API calls
â”‚       â””â”€â”€ Api/             # Axios configuration
â”œâ”€â”€ render.yaml
â””â”€â”€ vercel.json
```

## Run it locally

You will need Node.js, npm, and a MongoDB connection string.

### 1. Configure the backend

Create `Backend/.env`:

```env
MONGO_URI=mongodb://127.0.0.1:27017/ai-crm
JWT_SECRET=replace-this-with-a-long-random-secret
PORT=5000
NODE_ENV=development
```

`MONGO_URI` and `JWT_SECRET` are required. If your frontend runs at a different origin, set `CORS_ORIGINS` to a comma-separated list of allowed origins.

### 2. Start the API

```bash
cd Backend
npm install
npm run dev
```

The API starts at `http://localhost:5000`. Visit `http://localhost:5000/health` to check that the server is responding.

### 3. Configure and start the frontend

In another terminal:

```bash
cd frontend
npm install
```

For a local API, you can leave `VITE_API_URL` unset; the frontend defaults to `http://localhost:5000/api`. To point it somewhere else, create `frontend/.env` with:

```env
VITE_API_URL=http://localhost:5000/api
```

Then start Vite:

```bash
npm run dev
```

Open the local URL printed by Vite, usually `http://localhost:5173`.

## API overview

All lead routes require a valid access token. Send it in the `Authorization` header as a bearer token.

| Method | Path | Purpose |
| --- | --- | --- |
| `POST` | `/api/auth/register` | Create an account |
| `POST` | `/api/auth/login` | Sign in |
| `GET` | `/api/auth/get-me` | Get the current user |
| `GET` | `/api/auth/refresh-token` | Refresh an access token |
| `GET` | `/api/auth/logout` | End the current session |
| `GET` | `/api/auth/logout-all` | End all sessions |
| `POST` | `/api/leads/create-lead` | Create a lead |
| `POST` | `/api/leads/get-lead` | List and search leads |
| `POST` | `/api/leads/getleadby-id` | Fetch one lead |
| `PATCH` | `/api/leads/:id` | Update a lead, including its follow-up date |
| `POST` | `/api/leads/:id/notes` | Add an activity note |
| `DELETE` | `/api/leads/:id` | Delete a lead |

The health check at `GET /health` is public.

## Production builds and deployment

Build the frontend locally with:

```bash
cd frontend
npm run build
```

The repository includes a Vercel configuration for building the frontend and a Render configuration for running the API. Configure the API's `MONGO_URI`, `JWT_SECRET`, and `CORS_ORIGINS` in Render. Set the frontend's `VITE_API_URL` to the deployed API URL ending in `/api` in Vercel. The API's CORS allowlist must include the deployed frontend origin.

CSV files are generated in the browser when a user exports; the application does not need server-side file storage for exports.

## Notes on the codebase

- The frontend has separate `npm run build` and `npm run lint` commands.
- The backend currently has no automated test suite configured.
- Lead records are scoped to the signed-in user.
