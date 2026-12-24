# CollabSkool website v2

React 18, TypeScript, React Router and Vite 5. The marketing site is separate from the older `website/` deployment, the API and the Flutter repository. All instructions below are for review. A build, rollout and database change are separate decisions.

## Experience and data

- Home and the three role pages explain campaigns, creator selection and shoot bookings. The artwork is illustrative. Only the public showcase renders marketplace profiles. There are no static sample members or testimonials.
- `src/components/Showcase.tsx` requests `GET /api/web/showcase?limit=2&examples=1`. The backend reads the existing MongoDB role collections joined to active owners. Both groups require approved profiles, exclude private Instagram accounts and require public videographer visibility. Results prioritize images, then descending profile ID. Each group returns up to two profiles per role.
- The default `data` group excludes seeded and test identities. Only the explicit opt-in returns a separate `examples` group. A fictional example must have a registered seed owner and role document plus the role-specific reserved email pattern. People also require an avatar from the reviewed Indian portrait folder. Brands use their company logo. Examples omit verification and audience metrics. The UI identifies the whole example group, checks the sample flag and keeps the original role IDs. Missing groups never trigger a static fallback.
- Cards expose the role document ID, role, display name, public logo or avatar, city, up to two tags and optional verified Instagram figures. No owner IDs, contacts, portfolio items or verification secrets are needed. Broken images use initials. Loading, empty and failure states are distinct. Retry never fills gaps with samples. See [demo migration review](../docs/08-demo-portrait-review.md).
- Profile links are real anchors to `/p/{influencer|brand|videographer}/{24 lowercase hex characters}`. Both hosts must serve the same content. Production links alternate between the apex and www to support a cross-host tap in Safari. A preview stays on its own host. The OS determines whether an associated installed app opens. The fallback sends Android and iPhone visitors to the [Play Store](https://play.google.com/store/apps/details?id=com.collabskool) and [App Store](https://apps.apple.com/in/app/collabskool/id6837226237) respectively. Desktop offers both choices. Store URLs carry no profile ID. Tap the original link again after installing. There is no deferred install attribution to a person.
- The website and app use the same role ID for the public detail request at `/api/{role}/public/{id}`. The Flutter changes are in the separate `collabskool-app` checkout. The signed app release and host association files must work together.
- The role aliases `/creator`, `/brand` and `/videographer` redirect to the plural routes. The More menu includes About, guides (`/blog`), `/pricing`, `/auto-dm` (upcoming) and `/download`. The footer links to `/careers` for enquiries. The contact page, POST to `/api/contact/create`, six static policy pages and legacy redirects are retained. Review server-only paths before migrating hosts.

## Search engines

- `src/seo.ts` holds the title and description of every page, the schema.org facts, the sitemap and robots.txt. A new route needs an entry there, or it counts as "not found" and gets `noindex`.
- `npm run build` renders each page to HTML, so its text and tags are readable without JavaScript. The first render in the browser must match: read browser-only values (theme, season, storage) after mounting or with `useClientValue`.
- Guides are written in `src/guides.ts` and appear at `/blog/<slug>`. Change `updated` only after a real edit.
- The canonical host is `https://collabskool.com` (`VITE_SITE_DOMAIN`). `*.vercel.app` addresses send `noindex`, so the preview never competes with the real domain.
- `vercel.json` uses clean URLs (`/privacy-policy`, not `.html`) and permanently redirects the addresses Google knows from the old site: `/about-us`, `/contact-us`, `/enquiry`, `/blogs` and `/blog-detail`.
- `/p/<role>/<id>` serves the empty `app-link.html` with `noindex`.
- The SEO form in the admin panel feeds only the old `website/` pages.

## Local checks and preview diagnosis

### Start the public catalog preview on Windows

From the AdminPanel repository root with Node 24, dependencies installed in both folders and the existing private backend/.env configured, run these commands in separate terminals. Keep both open.

1. Run `npm --prefix backend run dev:web` and wait for the ready message.
2. Run `npm --prefix website-v2 run dev` and open http://localhost:5173/ and http://localhost:5173/pricing.

The preview binds only 127.0.0.1:5030 and runs the backend's existing public GET controllers for plans and showcase. It reads the database configured in backend/.env. Prefer a read-only account. It skips the full server's startup writes, automatic collections and indexes. No seed, migration or production HTTP fallback runs. Contact submissions, uploads, admin and mobile functions need the full backend with a dedicated development database. Stop the preview with Ctrl+C before starting the full backend. Never start both on port 5030.

If Vite reports ECONNREFUSED, first check http://127.0.0.1:5030/api/web/plans and then http://localhost:5173/api/web/plans. Both should return JSON with success true. Check database connectivity and the preview terminal if the first fails. If the full API is already listening, use it instead of starting a second copy.


From `backend/` run `node --test scripts/promotion.test.cjs scripts/showcase-flow.test.cjs ../website-v2/tests/local-proxy.test.mjs` with Node 24 for network-free regression checks. See the [review guide](../docs/08-demo-portrait-review.md) for migration tests. The following Vite commands run from `website-v2/`.

| Mode | Expected behavior |
| --- | --- |
| `npm run dev` | Open `http://localhost:5173`. With the default loopback API, Vite forwards same-origin browser requests to `http://127.0.0.1:5030`. |
| `npm run build` | TypeScript and Vite produce `dist/` with production API and store settings, then `tools/prerender.mjs` writes one finished HTML file per page. |
| `npm run preview` | Serves the built files. Changing backend availability on port 5030 does not override a compiled production URL. |

For local development, check `http://localhost:5173/api/web/showcase?limit=2&examples=1` in the browser. Expect HTTP 200 with JSON when the API is running. Omit `&examples=1` to check the members-only response. The browser should request port 5173 for local data. A direct browser fetch from 5173 to 5030 previously triggered a CORS rejection with HTTP 500. Hard refresh a stale tab if it still calls 5030. The dev proxy handles only showcase and upload reads plus same-origin JSON contact submissions. It strips browser credentials and does not change the backend origin list. Production and built previews use the configured API directly. Run `node --test tests/local-proxy.test.mjs` on Node 24 for offline proxy checks.

If the proxy reports connection refused, check backend startup separately. During an earlier startup failure the local Node resolver returned ECONNREFUSED for both SRV and TXT. Windows resolved the same records. Server startup waits for MongoDB before listening. The normal database bootstrap also maintains indexes and initializes a default admin, so it is unsuitable for a read-only review. The separate diagnostic helper in `backend/scripts/preview-website.cjs` was stopped. It requires explicit opt-in and a separate build, and must stay off during offline review. It served only the public showcase and static site on loopback. The contact endpoint was intentionally blocked there. Production returned 404 on the new showcase path at inspection time. See [dependency assessment](../docs/09-backend-dependency-review.md).

## Media

See [artwork provenance](MEDIA.md). The illustrated 24-second film uses a fictional example. The player chooses 540p for small screens or data-saving connections and 1080p otherwise. The MP4 is requested only after interaction. Native controls, English WebVTT, a transcript and an error state are available. The interactive walkthrough is user controlled and CSS honors reduced motion.

`video-src/tour.py` renders with the existing Python, NumPy, OpenCV, Pillow and FFmpeg toolchain. It writes H.264/AAC fast-start MP4 files and a poster in `public/video/`. Review caption timing in `tour.vtt` whenever editing. The old film files remain for existing links. The QR PNGs in `public/brand/` encode the two store destinations. Regenerate and scan them before changing either store URL.

## Proposed release path, pending authorization

1. Confirm the Vercel account and site owner. No matching project or Git integration was visible in the accessible scope for `vijender3826/AdminPanel`, the `website-v2` root or the public domain. The observed public site was LiteSpeed/Hostinger. The retired Vercel API and panel projects are unrelated. Creating or linking a project can trigger a deployment.
2. Review the separate API change and dependency fixes. The documented API target is the VPS backend service, not Vercel. Resolve permissions and test on staging first. Check CORS for the exact approved preview and production origins, all three public detail routes, empty groups, no private fields and availability of the showcase endpoint before promoting the site.
3. Only after approval, import the approved Git repository into an isolated Vercel website project, root `website-v2`, Vite preset, lockfile install with `npm ci`, build `npm run build`, output `dist`. Keep source outside the site root excluded from the build. Use an isolated preview without a custom production domain first. Verify the production branch before designating `main`. Feature branch pushes should produce previews and approved production branch changes should release only after the integration and project settings have been reviewed. No Git automation is assumed to be active.
4. Configure only the public settings `VITE_API_URL`, `VITE_SITE_DOMAIN`, `VITE_PLAY_STORE_URL`, `VITE_APP_STORE_URL` and the public Play App Signing certificate SHA-256 as `ANDROID_APP_SHA256`. The Android file is omitted when the value is missing. Malformed fingerprints fail the build. Never use a debug or upload certificate. Confirm the Apple signed application identifier matches `M44HP5MJH3.com.collabskool` and enable Associated Domains in provisioning. No server credentials belong in Vite.
5. Preserve the existing policies, `child-safety-standards.html` and server-only `config.js` after reviewing their contents and purpose. Check redirects, rewrites, TLS, API media, QR links and contact delivery on staging. Both collabskool.com and www.collabskool.com must serve `/.well-known/assetlinks.json` and `/.well-known/apple-app-site-association` directly with HTTP 200 and JSON MIME, without redirects or an HTML fallback. Both paths returned 404 on both hosts at inspection.
6. Release signed builds of the Flutter changes through approved test tracks first. Verify installed cold and warm taps, signed-out access, the Instagram callback, wrong IDs, uninstalled fallback, browser overrides and both hosts on physical devices. Keep the previous host and releases available for rollback. A local route test does not prove OS verification.

References include [Vercel Vite guidance](https://vercel.com/docs/frameworks/frontend/vite), [Android association files](https://developer.android.com/training/app-links/configure-assetlinks) and [Apple associated domains](https://developer.apple.com/documentation/xcode/supporting-associated-domains).
