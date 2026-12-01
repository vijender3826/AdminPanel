# 05 — Demo data, test logins and config changes (2026-12-01)

## Demo data for QA (`npm run seed:demo`)
Script: `backend/src/scripts/seed-demo-data.ts`, content in `backend/src/scripts/demo-data/content.ts`.

| Command (in `backend/`) | What it does |
|---|---|
| `npm run seed:demo` | Removes previous demo data, then creates everything again |
| `npm run seed:demo:clean` | Removes demo data only (DB documents + uploaded files) |
| `npm run seed:demo:accounts` | Prints every demo account (role, mobile, name) |

What gets created: 16 influencers, 8 videographers, 10 fictional brands, 10 general users (+ portfolios, Instagram stats,
audience insights, bank details, KYC), 22 campaigns in every state (active / completed / pending / draft / cancelled) with
applications in every status, payment orders and transactions, barter shipments, celebrity + general shoutouts,
encrypted chats, notifications, wallets, coins, referrals, subscriptions, payout requests, support tickets,
banners, offers, blogs, FAQs, and the policy pages (text taken from `website/*.html`).

Rules the script follows:
- Every document it creates is recorded in the `demo_seed_records` collection; cleanup deletes only those (plus documents the
  app later created for demo users). Real users are never touched.
- Photos come from Unsplash (free licence) by photo id and are uploaded through the normal storage provider
  (`collabskool/demo/...` in Firebase Storage). Brand logos and a "SAMPLE DOCUMENT" KYC image are generated locally
  (`backend/scripts/demo-media/`). Brands, people and numbers are fictional; emails use `example.com`.
- Don't run it against a production database with real users.

## Logging in to demo accounts
Demo mobiles start with the first value of `TEST_LOGIN_MOBILE_PREFIXES` (e.g. `9000010001`). With `TEST_LOGIN_ENABLED=true`,
these numbers get `TEST_LOGIN_OTP` and **no SMS is sent**. Pick the matching role on the login screen.

| Role | Example mobile |
|---|---|
| Influencer | 9000010001 (Ananya Sharma) |
| Videographer | 9000020001 (Aman Verma) |
| Brand | 9000030001 (Saanjh Ethnics) |
| General user | 9000040002 (Diya Kapoor) |

## Config / security changes
- **No secrets in code.** Removed hard-coded fallbacks (Truecaller key, Apple IAP secret, Instagram verify token, Apple bundle id,
  seed passwords, app Razorpay key). Everything comes from `backend/.env`; every variable the code reads is listed in `.env.example`.
- **Test login backdoor removed from code.** `auth.service.ts` had 4 hard-coded numbers that logged in with OTP 1234/123456 on any
  server. Now controlled by `TEST_LOGIN_ENABLED / TEST_LOGIN_OTP / TEST_LOGIN_MOBILES / TEST_LOGIN_MOBILE_PREFIXES`.
  Set `TEST_LOGIN_ENABLED=false` on a public production server (or keep only store-review numbers).
- **OTP no longer returned by the API** (`/api/user/auth/send-otp` returned `otpCode`, so anyone could log into any number).
  Only returned/logged when `EXPOSE_OTP_IN_RESPONSE=true` **and** `NODE_ENV` is not `production`.
- **Chat encryption on:** `CHAT_MESSAGE_SECRET` set. Keep it stable (changing it makes stored messages unreadable).
- **Storage:** `STORAGE_PROVIDER=firebase` → Firebase Storage bucket `collabhire-zxvly4` (shared with OyeCam; our objects live
  under `collabskool/`, delete is restricted to that prefix). Key file: `src/config/firebase-storage-service-account.json` (git-ignored).
- **Email:** SMTP from `.env` (Hostinger mail `team@collabskool.com`); `nodeMailerConfig.ts` no longer hard-codes Gmail.
- **Razorpay:** new test keys; app takes the key from the backend order response (`keyId`). New `RAZORPAY_WEBHOOK_SECRET` generated —
  enter the same value when creating webhooks (`/api/campaigns/payment/webhook`, `/api/shoutout/payment/webhook`,
  events `payment.captured` + `order.paid`).

## Later fixes (2026-12-01)
- **Welcome notification only once.** Login used to create "Welcome back, X" + "Login Successful" (and an SMS) on every login,
  and a new account got two welcome notifications. Now only a brand-new account gets one welcome (in-app + push + SMS);
  a normal login sends nothing. `sendAccountCreatedNotificationSafe` also skips if an `account_created` notification already exists.
- **Admin CORS on any local port.** `CORS_ALLOW_LOCALHOST=true` allows `http://localhost:<port>` / `127.0.0.1:<port>`
  (admin may start on 3001/3002 when 3000 is busy). Ignored when `NODE_ENV=production`; there, list exact origins in `ALLOWED_ORIGINS`.
  The admin Socket.IO server uses the same rule.
