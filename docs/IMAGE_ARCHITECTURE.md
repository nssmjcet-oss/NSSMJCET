# Image Delivery Architecture

## Why We Stopped Runtime Vercel Image Optimization
The 30-day Vercel baseline showed **3.3K / 5K Image Optimization Transformations (66%)** from 18 components importing `next/image` alongside dynamic gallery, team, and event animations. Reaching 5K pauses image optimization on Vercel Hobby until the billing window resets.

## Current Architecture
1. **`next.config.js`:** `images: { unoptimized: true }` eliminates `/_next/image` transformations entirely (**0/month**).
2. **Offline Compression (`scripts/optimize-static-assets.mjs`):**
   - Uses `sharp` locally (zero runtime CPU cost on Vercel).
   - Converts `public/uploads/nss-bg.png` (372 KB PNG) → `public/uploads/nss-bg.webp` (**8.4 KB**, **−97.7%**).
   - Resizes/compresses bundled event photos (`max 960px`, progressive mozjpeg q72), team/developer photos (`max 640px`), and palette-optimizes PNG logos while preserving alpha and official NSS emblem colors.
   - Original unoptimized copies are backed up locally in `_backup_public_assets/` (gitignored).
3. **Database-Backed Images (`/api/media/[type]/[id]` & `/api/team/image/[id]`):**
   - Base64 strings stored in MongoDB are **never** embedded inside public HTML/RSC payloads or list JSON responses.
   - MongoDB aggregations replace Base64 strings with a 14-byte sentinel (`__DATA_IMAGE__`) inside Atlas, converted by `lib/media-url.js` into `/api/media/...` or `/api/team/image/...` with a stable `?v=<updatedAt>` token.
   - Versioned URLs (`?v=unix_ts`) receive `Cache-Control: public, max-age=31536000, s-maxage=31536000, immutable`.
   - Unversioned URLs receive `public, max-age=604800, s-maxage=2592000, stale-while-revalidate=86400` (7-day browser / 30-day CDN), never falsely marked immutable.
   - Events route uses `{ images: { $slice: [idx, 1] } }` so fetching one photo never pulls an entire event gallery.
   - Gallery route fetches `{ thumbnail: 1, image: 1 }` for thumbs (`?thumb=1`) and `{ image: 1 }` only when enlarged.
4. **Browser Loading Optimization:**
   - Off-screen event cards, team portraits, drifting gallery cards, and developer photos use `loading="lazy"` and `decoding="async"`.
   - `EventsOpening.jsx` eagerly loads only the first two slides (`index <= 1`), relying on local pre-compressed `--preview` backgrounds so slow connections never show blank frames.
   - `LOCAL_EVENT_PHOTOS` omits 4 duplicate image copies on disk so browsers download 14 unique photos instead of 18.
5. **Upload Guardrails (`app/api/admin/upload/route.js` & `app/api/admin/gallery/route.js`):**
   - Strict MIME allowlist (`image/jpeg`, `image/png`, `image/webp`, `image/gif`).
   - **700 KB** max server payload for full images, **60 KB** max for gallery thumbnails.
   - Client-side compression via `utils/image-compression.js` handles HEIC and resizes before upload.

## Target File Sizes
| Category | Target | Current Shipped Status |
|---|---|---|
| Global wallpaper (`nss-bg.webp`) | 15–50 KB | **8.4 KB** |
| Logos (`nss-logo.png`, `sues-logo.png`) | 15–90 KB | **77.2 KB / 9.8 KB** |
| Developer portraits | 40–120 KB | **35.7–54.3 KB** |
| Bundled event photos (`public/uploads/events/`) | 50–150 KB | **42.3–110.5 KB** |
| Gallery thumbnails (upload cap) | 30–60 KB | Enforced ≤60 KB |
| Full uploaded images (upload cap) | 100–500 KB | Enforced ≤700 KB |
