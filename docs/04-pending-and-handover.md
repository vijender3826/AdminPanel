# 04 — Pending work, known issues, handover checklist

Status as of 2026-11-30. Same list (app-specific items included) is mirrored in `collabskool-app/docs/04-pending-and-handover.md`.

## 🔴 Urgent / security
- [ ] **Rotate the Firebase service-account key** — `backend/src/config/firebase-service-account.json` (with private key) is committed and pushed to GitHub. Generate a new key in Firebase console, delete the old one, load it from env/secret storage instead of git.
- [ ] **Rotate all secrets** the previous agency had: JWT secrets, Razorpay keys + webhook secret, SMS API key, Instagram Page token, Apple IAP shared secret, default admin password (current one is weak).
- [ ] **Instagram token data-access expires 2026-12-03** — a Meta app admin must re-authorise, otherwise production Instagram verification stops.
- [ ] Remove hard-coded fallback Truecaller key in `src/services/truecaller.service.ts`.
- [ ] Mobile app uses a Razorpay **test** key hard-coded in two controllers; payments should use the key returned by the backend / live keys.

## 🟠 Functional gaps
- [ ] **Instagram posts**: code is ready (see 03 §3); needs Meta Business Discovery permission on the "collabSkool" app (App Review). Only Business/Creator accounts work.
- [ ] **Instagram DM verification** only works against the server registered as webhook in the Meta app (production). For local testing you need an HTTPS tunnel + a dev Meta app.
- [ ] Instagram stats: TrendHero now returns `captcha_invalid`; Puppeteer scraping of instagram.com is fragile and against Instagram ToS → move to official APIs.
- [ ] Instagram profile picture URLs (CDN) expire after some days → download and store them (S3/local) on sync.
- [ ] Policy pages: the app renders policy `content` as plain text, but admin saves HTML (Jodit) → tags would show in the app. Strip/render HTML in the app.
- [ ] Policy content is empty in the DB — add via admin CMS (copy from `website/*.html`).
- [ ] Website enquiry/contact forms are not connected to `/api/enquiry` and `/api/contact`.
- [ ] Admin panel: remove/hide ERP template pages with no backend (products, orders, dispatch, sales, beat-plans, finance, employees, headquarters, pincodes…). `next.config.ts` image hosts don't include the API/S3 domain.
- [ ] Educator module: admin pages exist, backend routes commented out.

## 🟡 Tech debt
- Per-request MongoDB transaction middleware (`app.ts`) — every request opens a session/transaction; heavy and requires a replica set.
- Production runs via `nodemon` + `ts-node` instead of `tsc` build + node/PM2.
- No tests, no CI, no Docker/PM2/nginx config in the repo.
- `npm audit`: backend reports many vulnerable deps (6 critical) — review before upgrading.
- Chat socket CORS is `*`.

## Ask the client
1. Which of these accounts are in the client's name vs the previous agency's: MongoDB/Atlas, servers (31.97.232.1, 13.201.99.31, api.collabskool.com), domain/DNS, GitHub, Firebase, Razorpay, SMSGatewayHub + DLT entity, Meta app + Page + IG account, Apple Developer, Google Play Console, AWS S3, Shiprocket, email.
2. Transfer of all of the above to the client's own accounts; add us as admins/developers.
3. Is the app live on the stores? Real payments/users in production?
4. Live Razorpay account (KYC done)?
5. Meta app: admin access, webhook callback URL, App Secret, Live vs Development mode, App Review for Business Discovery, token renewal before 2026-12-03.

## Ask the previous agency
1. The **production** `.env` (the one given was a dev/test copy and was corrupted by copy-paste).
2. MongoDB production connection + latest backup; uploads backup (S3 bucket or server `/uploads`).
3. Server access (SSH), how it is deployed (PM2/nginx/SSL/ports).
4. **Android upload keystore** (`.jks` + `key.properties` passwords) — without it Play Store updates are impossible.
5. iOS certificates/profiles, App Store Connect access.
6. Transfer GitHub repos to the client's org; any unpushed branches/code.
7. Known bugs, pending features, API docs, which Flutter version they built with.

## Launch content (decided approach)
Don't seed fake influencers/campaigns in production. Use a "Founding Creators" onboarding (real creators, with perks), 5–20 real pilot brand campaigns (barter is fine), real counts/testimonials, and good empty states.
