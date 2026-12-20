# Cost Optimization Architecture — NSS MJCET 2.0

Target monthly infrastructure expenditure: **₹0** (Vercel Hobby + MongoDB Atlas M0 Free + Firebase Spark Auth).

## Root Causes Discovered & Fixed

| Problem Found | Impact on Free Tier | Fix Implemented |
|---|---|---|
| Vercel Image Optimization enabled across 18 `next/image` files (`/_next/image` hit **3.3K / 5K** transformations = **66%**) | Would pause image delivery at 5,000/month | Set `images: { unoptimized: true }` in `next.config.js` and pre-compressed static assets offline via `sharp` (**0** runtime Vercel transformations). |
| Global wallpaper `public/uploads/nss-bg.png` was **372 KB** PNG (and identical duplicate `nss-bg.jpg`) | Loaded on almost every public page | Generated `public/uploads/nss-bg.webp` (**8.4 KB**, **97.7% smaller**) and switched `app/globals.css` + `data/localEventPhotos.js` to WebP. |
| 18 bundled event photos in `public/uploads/events/` totaled ~2.3 MB (with 4 duplicate files listed in `LOCAL_EVENT_PHOTOS`) | Excess Fast Data Transfer & slow mobile splash/hero | Resized/compressed via `scripts/optimize-static-assets.mjs` (`max 960px`, progressive JPEG q72) and removed the 4 duplicate entries from `LOCAL_EVENT_PHOTOS` (`3,165.2 KB → 1,717.0 KB`, **−45.8%** overall). |
| Public APIs transferred raw Base64 blobs out of MongoDB (`content?pageId=hero` **234 KB**, `announcements` **86.7 KB**) | High Atlas transfer & Vercel Fast Origin Transfer | Added `lib/media-projection.js` (`mediaFieldExpr`, `firstImageCoverExpr`) to evaluate `data:image` inside MongoDB aggregations and return lightweight `/api/media/...` URLs with `?v=<updatedAt>` version tokens. |
| `app/(public)/page.js` called `fetch(..., { cache: 'no-store' })` on every visit for `hero` and `live_event` | Unnecessary serverless invocations & MongoDB reads | Switched both to `fetchWithCache(..., { ttlMs: 300000 })` backed by `revalidate = 300` + CDN headers. |
| `app/(public)/announcements/page.js` used `revalidate = 10` (10 seconds) | Excessive ISR revalidations and MongoDB load | Increased to `revalidate = 600` (10 min); admin edits still call `revalidatePath`. |
| `app/api/team/current` & `app/api/team/archive` returned `Cache-Control: no-store` and `email` in public payloads | Extra invocations + exposed member emails | Switched to `revalidate = 3600`, CDN headers, MongoDB aggregation projection, and dropped `email` from public payloads. |
| `app/api/revalidate` had no authentication check | Bots could trigger unlimited ISR purges | Protected with `getAuthUser` + `requireAdmin`, path validation, and `MAX_PATHS = 10`. |
| Contact & volunteer POST endpoints had no rate limit or field length clamping | Spam could exhaust Atlas 512 MB storage / 500 connections | Added zero-DB-write `lib/rate-limit.js` (5 req / 10 min per IP per warm instance), `clampString`, and sanitized error messages. |
| `app/api/admin/upload` accepted arbitrary payloads | Risk of oversized or non-image Base64 bloating Atlas | Added MIME allowlist (`jpeg/png/webp/gif`) and **700 KB** size cap (`413 Payload Too Large`). |
| Firebase Storage SDK initialized eagerly in `lib/firebase.js` & `lib/firebase-admin.js` | Dead code referencing a Blaze-required service | Removed `getStorage()` initialization (`storage = null`, `adminStorage = null`) to stay strictly on Spark. |
| `DriftingGallery.jsx` bypassed client cache with raw `fetch('/api/gallery')` | Redundant origin call on every gallery visit | Switched to `fetchWithCache('/api/gallery', { ttlMs: 300000 })` + unmount guard + `decoding="async"`. |

## Strict Zero-Cost Guardrails
- No paid plans, credit cards, billing accounts, or Firebase Blaze enabled.
- All originals in `public/uploads/` were backed up locally to `_backup_public_assets/` (gitignored).
- All database/auth/admin behavior remains intact.
- Zero destructive DB migrations or schema drops performed.

## What Could Still Trigger Free-Tier Limits
- **Vercel Hobby** is strictly for non-commercial projects and pauses resources instead of billing overages. Sudden viral traffic (>100 GB egress/month or >10 GB Fast Origin Transfer/month) would temporarily throttle the site.
- **MongoDB Atlas M0** holds **512 MB** uncompressed data + indexes and **500 concurrent connections**. Because uploaded images still live as Base64 inside MongoDB (since Firebase Storage requires Blaze), adding hundreds of high-res event/gallery images can fill 512 MB. A free external object store (e.g., Cloudflare R2 free tier — requires card verification, or keeping strict photo caps + compression) is a future decision if storage approaches 70%.
- **In-memory rate limiting** is per warm serverless instance, not global; pair with Vercel Firewall rules if bot floods occur.
