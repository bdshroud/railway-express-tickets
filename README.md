# Railway Express Tickets

Two deployables: Next.js in `web/` and an Express + Better Auth API in `api/`. Architecture and behavior live in `docs/`; see `docs/architecture/ADR/`.

## Local development

Run **both** servers, each in its own terminal.

**Terminal 1 — API** (port 5000)

```bash
cd api
cp .env.example .env   # first time only; fill in the values
npm install
npm run dev
```

You should see `You successfully connected to MongoDB!` and `API listening on http://localhost:5000`.

**Terminal 2 — web** (port 3000)

```bash
cd web
cp .env.example .env.local   # first time only
npm install
npm run dev
```

Open http://localhost:3000.

## How the two talk

The web app rewrites `/api/*` to `API_URL` (default `http://localhost:5000`), so the browser only ever talks to port 3000. That keeps Better Auth cookies same-origin, and is why `BETTER_AUTH_URL` is the web origin (`http://localhost:3000`).

If the API is not running, the rewrite cannot connect and Next returns **500** for `/api/auth/*` — for example in the sign-up form. Check the API terminal before debugging auth.

## Build

```bash
cd api && npm run build && npm start   # tsc -> dist/, then node dist/server.js
cd web && npm run build                # Next.js production build
```

## Environment

- `api/.env` — `DB_USER`, `DB_PASS`, `BETTER_AUTH_SECRET`, `BETTER_AUTH_URL`, `BETTER_AUTH_TRUSTED_ORIGINS`
- `web/.env.local` — `API_URL`

`.env` files are gitignored; only `.env.example` files are committed. Never commit real secrets.
