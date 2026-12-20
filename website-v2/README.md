# CollabSkool website v2 (React)

New brand site for collabskool.com, built on the DUOD brand kit system (`../DUOD`):
Ember `#FF4B1C`, Carbon `#101010`, Porcelain `#F7F6F2`, DM Sans + DM Mono (self-hosted, OFL licence in `public/fonts`).
The old static site in `../website` is untouched and stays live until this one replaces it.

Stack: Vite 5 + React 18 + TypeScript + React Router. No CSS framework — tokens in `src/styles/global.css`.

## Run / build
```bash
npm install
npm run dev       # http://localhost:5173 (uses .env.development -> local backend)
npm run build     # -> dist/   (uses .env.production -> https://api.collabskool.com)
npm run preview   # serve dist/ on http://localhost:4173
```

## Pages
| Route | File |
|---|---|
| `/` | `src/pages/Home.tsx` |
| `/influencers`, `/brands`, `/videographers` | `src/pages/RolePage.tsx` (copy in `src/content.ts`) |
| `/about` | `src/pages/About.tsx` |
| `/contact` | `src/pages/Contact.tsx` — posts to `POST {VITE_API_URL}/api/contact/create` |
| `/privacy-policy.html`, `/terms-and-conditions.html`, `/refund-policy.html`, `/data-deletion.html`, `/delete-account.html` | static copies in `public/` (same URLs as v1, used by Meta and Google Play) |

All copy lives in `src/content.ts`. Only write claims the app really supports (no invented stats or testimonials).

## Deploy (Hostinger web hosting, public_html)
1. `npm run build`
2. Upload **the contents of `dist/`** (including the hidden `.htaccess`) to `public_html`.
3. Do not delete files that exist only on the server: `child-safety-standards.html`, `config.js`.
4. `.htaccess` sends React routes to `index.html` and 301-redirects the old v1 URLs
   (`about-us.html` -> `/about`, `contact-us.html` / `enquiry.html` -> `/contact`, `blogs.html` -> `/`).

The backend must allow the site origin in `ALLOWED_ORIGINS` (already set for collabskool.com and www).
