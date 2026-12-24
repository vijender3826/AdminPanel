# CLAUDE.md — AdminPanel repo (CollabSkool backend + admin + website)

Entry point for AI code editors (Claude Code, Cursor, Copilot) and new developers.
Read this first, then the files in [docs/](docs/).

## What this repo is
CollabSkool is an influencer-marketing marketplace (brands ↔ influencers ↔ videographers ↔ users).
This repo holds everything except the mobile app:

| Folder | What | Stack |
|---|---|---|
| `backend/` | REST API + Socket.IO for the app, admin panel and website | Node.js, Express 4, TypeScript (run with ts-node), MongoDB/Mongoose 8 |
| `admin/` | Admin panel | Next.js 15 (app router), React 19, Tailwind, AntD |
| `website/` | Marketing site (collabskool.com) | Static HTML/JS, Apache `.htaccess` |

The Flutter mobile app lives in a separate repo: `collabskool-app` (see its `CLAUDE.md`).

## Docs
- [docs/01-project-overview.md](docs/01-project-overview.md) — architecture, modules, deployment, integrations
- [docs/02-local-setup.md](docs/02-local-setup.md) — run backend + admin locally, env keys
- [docs/03-changes-2026-11-30.md](docs/03-changes-2026-11-30.md) — what was changed in the first working session
- [docs/04-pending-and-handover.md](docs/04-pending-and-handover.md) — open issues, TODOs, what to get from client/previous agency
- [docs/05-demo-data-and-test-login.md](docs/05-demo-data-and-test-login.md) — `npm run seed:demo`, demo/test logins, env-only secrets, storage/email/Razorpay setup, Vercel
- [docs/06-work-on-two-computers.md](docs/06-work-on-two-computers.md) — `tools/workspace/workspace.js save|load`: sync code + encrypted secrets between computers
- [docs/07-changes-2026-12-02.md](docs/07-changes-2026-12-02.md) — account status/role events, admin custom notifications, cascade delete, direct video upload, admin redesign (light/dark)

## Run locally (short version)
```bash
# backend (port 5030) — reads ONLY backend/.env
cd backend && npm install && npm run dev
# admin (port 3000)
cd admin && npm install --legacy-peer-deps && npm run dev
```

## Production (VPS) — the only deployed backend
Vercel was retired on 2026-12-11. Production runs with Docker Compose on the VPS in `/var/www/collab`
(`compose.yaml` here): `collab-backend` → 127.0.0.1:5101 (api.collabskool.com), `collab-admin` → 127.0.0.1:5102
(admin.collabskool.com), nginx + certbot in front. The server's env is `/var/www/collab/backend/.env` (not in git).
Deploy: `cd /var/www/collab && git pull && docker compose up -d --build backend` (add `admin` when it changed).
Logs: `docker logs -f collab-backend`. The VPS also hosts an unrelated project (oyecam, PM2) — don't touch it.

## Rules / gotchas for anyone editing this repo
- **Never hard-code credentials or config values** (keys, tokens, passwords, OTPs, test numbers, URLs of our servers). Read them via
  `config` from `backend/.env` and add the variable (empty) to `.env.example`. No literal fallbacks like `process.env.X || "secret"`.
- **Never commit secrets.** `backend/.env`, `backend/.env.development`, `admin/.env.local` are git-ignored. Only `backend/.env.example` is committed. `backend/src/config/firebase-service-account.json` is (unfortunately) already committed — see pending doc.
- Backend config loads `backend/.env` only (`src/config/config.ts`). A file named `.env.development` is NOT read.
- Throw `ApiError(statusCode, message, data?)` from services; the global error handler (`src/middlewares/errorHandler.ts`) sends `statusCode`, `message` and `data` to the client.
- A global middleware in `src/app.ts` opens a MongoDB **transaction for every request** → MongoDB must be a replica set (Atlas is fine; a plain local `mongod` is not).
- Routes are mounted in `src/routes/index.ts` under `/api`. Admin routes are under `/api/admin/...`.
- Models live in `src/modals/` (folder name is "modals", not "models").
- States and cities live in the database (admin: State / Cities pages) and are suggested by `GET /api/location/suggest/{states,cities}`.
  `npm run seed:locations` shows what the full India list (`src/config/indiaCities.ts`) would add; `-- --apply` writes it. Deploy the
  backend before applying: older code expects the unique index on the city name alone. Test: `scripts/location-suggest.test.cjs`.
- Admin panel is built on an old ERP/CRM template: many pages (products, orders, dispatch, sales, beat-plans…) have **no backend** and are unrelated to CollabSkool.
