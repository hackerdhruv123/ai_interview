# InterviewAce AI

Interview preparation app with a React/Vite frontend and an Express backend.

## Local development

- Backend: copy `server/.env.example` to `server/.env`, fill in the PostgreSQL settings, then run `cd server`, `npm install`, and `npm run dev`.
- Apply `server/schema.sql` to the configured PostgreSQL database. It is safe to apply to an existing database and does not delete data.
- Frontend: run `cd client`, `npm install`, then `npm run dev`. Local development calls `http://localhost:5000/api` by default; set `VITE_API_URL` only when pointing at a different API.
- Check backend and database connectivity at `http://localhost:5000/health`.

## Deploy

- **Vercel frontend:** import this repository and set the project Root Directory to `client`. Build command: `npm run build`; output directory: `dist`.
- **Render backend:** create a Blueprint from this repository using `render.yaml`. Render will prompt for the secret values listed in `server/.env.example`. The frontend uses `VITE_API_URL` (see `client/.env.example`) to select the backend API URL.

The local `.env` file, uploaded resumes, dependencies, and build output are excluded from Git.
