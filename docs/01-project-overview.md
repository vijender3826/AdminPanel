# 01 — Project overview

## Product
CollabSkool connects four kinds of accounts (one mobile number = one role):

| Role (API value) | App label | Does |
|---|---|---|
| `general_user` | User | Browses creators, books celebrity shoutouts (text/voice/video), spin-wheel rewards, refer & earn |
| `influencer` | Influencer | Portfolio, links Instagram (stats + DM verification), applies to campaigns, earns to wallet |
| `brand` | Brand | Creates paid/barter campaigns, pays via Razorpay, assigns influencers, ships products (Shiprocket) |
| `videographer` | Videographer | Portfolio, takes shoot bookings |
| `educator` | — | Model exists; routes are commented out in `routes/index.ts` |

Cross-cutting: OTP login/registration (same flow), KYC, bank details + withdrawals, wallet, chat (Socket.IO), push (FCM), subscriptions (Razorpay + Apple IAP), referrals, CMS (banners, blogs, FAQs, policies, SEO).

## System diagram
```
 Flutter app (collabskool-app) ─┐
 Admin panel (admin/, Next.js) ─┼──► backend/ (Express, /api, Socket.IO /socket.io + /chat) ──► MongoDB
 Website (website/, static) ────┘            │
                                             ├─ Razorpay, Apple IAP        (payments/subscriptions)
                                             ├─ Firebase Admin (FCM push)  (src/config/firebase-service-account.json)
                                             ├─ SMSGatewayHub / Twilio     (OTP SMS)
                                             ├─ Meta Graph API             (Instagram DM verification webhook, posts)
                                             ├─ TrendHero + Puppeteer      (Instagram profile stats scraping)
                                             ├─ AWS S3 (optional)          (uploads; falls back to src/public/uploads)
                                             ├─ Shiprocket                 (barter campaign shipping)
                                             └─ Nodemailer, Truecaller
```

## Backend layout (`backend/src`)
| Path | Contents |
|---|---|
| `server.ts` | HTTP server, Socket.IO (`configureSocket`) and chat socket on path `/chat` (JWT auth) |
| `app.ts` | Express middleware: ipBlocker, helmet, CORS, rate limit, per-request Mongo transaction, `/api` routes, error handlers |
| `config/` | `config.ts` (all env → typed config), DB, logger, socket, Razorpay, S3, Shiprocket, Firebase JSON |
| `routes/index.ts` | Mounts every router under `/api` |
| `admin/<module>/` | Admin-only controllers/routes (CMS, campaigns, rewards, settings, transactions…) |
| `public/<module>/` | App/website-facing controllers/routes (user auth, influencer, brand, campaign, chat, wallet, instagram…) |
| `services/` | Business logic (auth/OTP, campaign, payment, wallet, instagram, notifications…) |
| `modals/` | Mongoose models |
| `middlewares/` | auth (`authenticateToken`, `authorize`), CORS, rate limit, S3 upload, error/404 handlers |
| `utils/` | `ApiError`, `ApiResponse`, `asyncHandler`, email/SMS helpers, default-admin creation |
| `scripts/`, `../scripts/` | Seed scripts (`npm run seed:*`) — `seed:marketplace` creates **fictional** demo influencers, dev only |

### Auth flow (mobile)
`POST /api/user/auth/send-otp {identifier, role}` → `POST /api/user/auth/verify-otp {identifier, role, otp, fcmToken}`.
New numbers are registered on verify (`isNewUser: true`). If the number already exists under another role the API returns
**409** with `data.code = "ROLE_CONFLICT"` and `data.existingRole / existingRoleLabel` (added 2026-11-30).

### Instagram
- Stats: `InstagramService.getUserData` → TrendHero API (currently returns `captcha_invalid`) → Puppeteer scrape of instagram.com fallback.
- Verification: app gets a `VERIFY-xxxx` key; influencer DMs it to @collabskool; Meta sends a webhook to `POST /api/instagram/webhook`; backend matches sender username + key. Webhook only reaches the server configured in the Meta app (production), so this can't complete against a local backend.
- Recent posts: `fetchRecentMedia` via Meta **Business Discovery** (added 2026-11-30). Blocked until the Meta app gets that permission (Graph error #10).

## Admin panel (`admin/`)
Next.js app router. API base from `NEXT_PUBLIC_BASE_URL`; axios helpers in `src/hooks/apiUtils.ts` and `src/hooks/useFetch.ts`
(request paths already include `/api/...`). Admin JWT stored in `localStorage.adminToken`. Login: `POST /api/admin/login`.
Relevant sections: brand / influencer / videographer approvals, campaigns, rewards, referrals, subscriptions, transactions, banks,
CMS (banners, blogs, FAQs, privacy policy, terms, refund policy, SEO, web CMS), settings/platform-pricing.

## Website (`website/`)
Static pages (home, about, blogs, contact, enquiry, policies). `.htaccess` strips `.html`.
Enquiry/contact forms are **not wired**: endpoints in `enquiry.js` are empty and `contact-us.js` never sends (backend `/api/enquiry` and `/api/contact` exist).

## Deployment (as found — no deploy config in repo)
| Piece | Where (best evidence) |
|---|---|
| API (production) | `https://api.collabskool.com` (app default) |
| Older API host | `http://31.97.232.1:5030` (commented in app) |
| Admin panel | `http://13.201.99.31:7000` (admin `.env.*.example`) |
| Website | `collabskool.com` (Apache) |
| Firebase project | `collabskool-da52c` |
| Repos | `github.com/vijender3826/AdminPanel`, `github.com/vijender3826/collabskool-app` (previous developer's personal account) |

Production runs `npm start` = `nodemon src/server.ts` (ts-node), not a compiled build. No Dockerfile/PM2/CI in the repo.
