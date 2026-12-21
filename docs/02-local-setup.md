# 02 — Local setup (backend + admin)

Tested on Windows 11, Node 24, npm 11 (2026-11-30). Secrets are **not** in this repo — get them from the team (see [04](04-pending-and-handover.md)).

## 1. Backend (`backend/`, port 5030)

```bash
cd backend
npm install
cp .env.example .env      # then fill values (see table)
npm run dev               # nodemon + ts-node, reloads on src/ and .env changes
```
Expected log: `Pinged MongoDB deployment successfully` → `MongoDB connected to <DB_NAME>` → `Server is running at http://localhost:5030`.
On first start with `INIT_ADMIN=true` it creates the default admin (`ADMIN_EMAIL` / `ADMIN_PASSWORD`).

> The backend reads **only `backend/.env`**. `.env.development` / `.env.production` are ignored by the code (and by git).

### `backend/.env` keys

| Key | Required | Notes |
|---|---|---|
| `NODE_ENV` | yes | `development` locally (defaults to `production` if missing) |
| `PORT` | yes | `5030` |
| `APP_BASE_URL`, `FRONTEND_URL` | yes | local: `http://localhost:5030`, `http://localhost:3000` |
| `DB_URL` | **yes** | Mongo connection string **without** trailing `/` and without db name (code builds `${DB_URL}/${DB_NAME}`). Must be a replica set (Atlas) |
| `DB_NAME` | **yes** | e.g. `collab` |
| `JWT_SECRET`, `REFRESH_TOKEN_SECRET` | **yes** | random 64-hex strings; `JWT_EXPIRES_IN`, `REFRESH_EXPIRES_IN`, `MAX_AGE` |
| `CORS_ENABLED` / `ALLOWED_ORIGINS` | yes | with CORS on, every browser origin must be listed (comma separated), e.g. `http://localhost:3000` — otherwise admin panel requests are blocked |
| `RATE_LIMIT_ENABLED`, `RATE_LIMIT_MAX`, `RATE_LIMIT_WINDOW_MS` | no | |
| `BLOCKED_IPS` | no | comma list; don't put your own LAN IP here |
| `INIT_ADMIN`, `ADMIN_NAME`, `ADMIN_EMAIL`, `ADMIN_PASSWORD` | yes (first run) | default admin |
| `SMS_ENABLED`, `SMS_PROVIDER` (`smsgatewayhub`), `SMS_API_KEY`, `SMS_SENDER_ID`, `SMS_TEMPLATE_ID`, `SMS_ROUTE`, `SMS_CHANNEL`, `SMS_DCS`, `SMS_FLASHSMS`, `SMS_ENTITY_ID` | for OTP | with `SMS_ENABLED=true` real SMS is sent (costs credits). The OTP is also printed in the backend log (`OTP sent to …`) |
| `TWILIO_*` | no | only if `SMS_PROVIDER=twilio` |
| `NOTIFICATION_ENABLED`, `NOTIFICATION_PROVIDER=firebase`, `FIREBASE_PROJECT_ID` | push | Firebase Admin itself uses `src/config/firebase-service-account.json` |
| `S3_ENABLED` + `S3_REGION/BUCKET/ACCESS_KEY_ID/SECRET_ACCESS_KEY/BASE_URL` | no | `S3_ENABLED=false` → uploads saved to `backend/src/public/uploads` (git-ignored) |
| `PAYMENT_ENABLED`, `PAYMENT_GATEWAY=razorpay`, `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, `RAZORPAY_WEBHOOK_SECRET` | payments | current keys are **test** keys |
| `INSTAGRAM_WEBHOOK_VERIFY_TOKEN`, `INSTAGRAM_GRAPH_ACCESS_TOKEN` | Instagram | Page token of Meta app "collabSkool". Optional `INSTAGRAM_BUSINESS_ACCOUNT_ID` (else resolved from the token) |
| `APPLE_IAP_SHARED_SECRET`, `APPLE_BUNDLE_ID` | iOS subs | |
| `EMAIL_*` | no | `EMAIL_ENABLED=false` currently |
| `SHIPROCKET_EMAIL`, `SHIPROCKET_PASSWORD` | barter shipping | |
| `CHAT_MESSAGE_SECRET` | recommended | chat message encryption is off without it |
| `TRUECALLER_API_KEY` | no | code has a hard-coded fallback (should be removed) |
| Business knobs | no | `GST_PERCENTAGE`, `COIN_TO_MONEY_RATE`, `MINIMUM_COINS_TO_CONVERT`, `CAMPAIGN_ADMIN_COMMISSION_TYPE/VALUE`, `SHOUTOUT_*`, `SPIN_DAILY_LIMIT` (defaults in `config.ts`) |

### Useful checks
```bash
curl http://localhost:5030/api/banks                           # 200 = up
curl -X POST http://localhost:5030/api/admin/login \
  -H "Content-Type: application/json" -d '{"email":"<ADMIN_EMAIL>","password":"<ADMIN_PASSWORD>"}'
```
`GET /` returns `Route Not Found` — that's normal, all APIs are under `/api`.

### Seed scripts (dev/demo data only)
`npm run seed:banks`, `seed:web-cms`, `seed:test-users`, `seed:marketplace` (fictional influencers with fake follower counts — **never run on production**).
Privacy policy / terms are **not** seeded — add them in admin → CMS (text exists in `website/privacy-policy.html`, `website/terms-and-conditions.html`).

## 2. Admin panel (`admin/`, port 3000)

```bash
cd admin
npm install --legacy-peer-deps      # plain npm install fails on React 19 peer deps
```
Create `admin/.env.local` (git-ignored):
```
NEXT_PUBLIC_BASE_URL=http://localhost:5030
NEXT_PUBLIC_API_URL=http://localhost:5030
NEXT_PUBLIC_SOCKET_URL=http://localhost:5030
```
```bash
npm run dev       # http://localhost:3000/auth/login
```
`http://localhost:3000` must be in the backend's `ALLOWED_ORIGINS`.

## 3. Mobile app against this backend
See `collabskool-app/docs/02-local-setup.md`. Short version: phone over USB, `adb reverse tcp:5030 tcp:5030`,
`flutter run --dart-define=API_HOST=http://127.0.0.1:5030`.

## Troubleshooting

### Windows Atlas discovery in development

If Node reports `querySrv ECONNREFUSED` while Windows can resolve the Atlas hostname, restart the backend with a fresh `npm run dev` in `backend/`. An existing nodemon process keeps its previous launch command even after `rs`. Only use the normal server with a database approved for startup writes. The startup path can maintain indexes and initialize an admin.

The development command preloads `scripts/dev-bootstrap.cjs`, which loads `scripts/dev-atlas-dns.cjs`. It keeps working Node lookups and uses the Windows DNS client on transient Atlas SRV or TXT errors. Both MongoClient and Mongoose use the fallback. It makes no system DNS changes and leaves production entrypoints alone. Run `node --test scripts/atlas-dns.test.cjs` for synthetic checks without a connection.

### Firebase Storage and push notifications

The storage app is separate from the default Firebase messaging app. Check the Storage project and the existing storage-specific configuration. Relative service-account paths resolve from the backend working directory. The documented local Storage resource is the git-ignored `backend/src/config/firebase-storage-service-account.json`. Never substitute a messaging key or paste key contents into chat or logs.

When that configured file is missing, the development bootstrap also accepts a single matching `collabhire-zxvly4-firebase-adminsdk-*.json` in the same directory for the matching Storage bucket and project. Explicit alternate paths and base64 configuration take precedence. Do not change bucket access or rerun seeds to troubleshoot missing images.
| Symptom | Cause / fix |
|---|---|
| `Missing DB_URL or DB_NAME` / exits on start | `.env` missing or values in a commented line |
| Admin: every request fails with CORS | add the admin origin to `ALLOWED_ORIGINS` |
| `Transaction numbers are only allowed on a replica set` | use Atlas / a replica set (per-request transaction middleware) |
| Backend not reachable right after editing a `.ts` file | nodemon restart takes ~10–20 s (ts-node compile) |
| `npm install` ERESOLVE in admin | use `--legacy-peer-deps` |
