# Multi-Layer Caching Strategy

## Layers
1. **Browser Cache & Immutable Versioned Media:**
   - Static `/_next/static/*`: `public, max-age=31536000, immutable`.
   - Versioned `/api/media/...?v=<updatedAt>` and `/api/team/image/...?v=<updatedAt>`: `public, max-age=31536000, s-maxage=31536000, immutable`.
   - Unversioned `/api/media/...` & `/uploads/*`: `public, max-age=604800, s-maxage=2592000, stale-while-revalidate=86400` (never falsely immutable).
2. **Client-Side Cache (`utils/client-cache.js`):**
   - Bounded LRU-like `memoryCache` (`MAX_MEMORY_ENTRIES = 80`) prevents unbounded tab growth.
   - `sessionStorage` persistence (skipped over 450 KB to avoid quota errors).
   - `inFlightRequests` deduplicates simultaneous calls (e.g., `Home` + `EventSlider` both requesting `/api/events`).
   - **Stale-on-error fallback:** If a background refresh fails (429, 5xx, Atlas timeout, offline), returns the last valid cached response instead of rendering blank sections.
3. **Vercel Edge CDN + Next.js ISR (`vercel.json` + Route `revalidate`):**

| Resource | `revalidate` / `s-maxage` | `stale-while-revalidate` |
|---|---|---|
| `/api/content`, `/api/gallery`, `/gallery` | 5 min (`300s`) | 1 hr (`3600s`) |
| `/api/announcements`, `/announcements` | 10 min (`600s`) | 24 hr (`86400s`) |
| `/api/events`, `/api/stats`, `/api/flagship` | 30 min (`1800s`) | 24 hr (`86400s`) |
| `/api/hero`, `/api/chairman`, `/api/program-officer`, `/api/governing-body`, `/api/developers`, `/api/portals`, `/api/team/current`, `/api/team/archive`, `/events`, `/team` | 1 hr (`3600s`) | 24 hr (`86400s`) |
| `/api/media/*`, `/api/team/image/*` (versioned `?v=`) | 1 yr (`31536000s`) immutable | — |
| `/api/media/*`, `/api/team/image/*` (unversioned) | 30 d (`2592000s`) | 24 hr (`86400s`) |
| `/api/admin/*`, `/api/auth/*`, `/api/contact`, `/api/volunteer/register`, `/api/revalidate` | **Never cached (`force-dynamic`)** | — |

## On-Demand Cache Invalidation
Every admin mutation route invalidates affected pages **and** API routes:
- **Events (`app/api/admin/events/route.js`):** `/`, `/events`, `/api/events`, `/api/stats`
- **Team (`app/api/admin/team/route.js`):** `/team`, `/team/archive`, `/api/team/current`, `/api/team/archive`, `/api/stats`, `/`
- **Announcements (`app/api/admin/announcements/route.js`):** `/`, `/announcements`, `/api/announcements`
- **Content (`app/api/admin/content/route.js`):** `/`, `/about`, `/unit`, `/volunteer`, `/api/content`, `/api/hero`, `/api/stats`
- **Flagships (`app/api/admin/flagship/route.js`):** `/`, `/api/flagship`
- **Gallery (`app/api/admin/gallery/route.js`):** `/gallery`, `/api/gallery`
- **Media updates:** Updating a record bumps `updatedAt`, producing a new `?v=<unix_ts>` URL so browsers/CDN fetch the new image immediately with zero manual purge required.
- **`/api/revalidate`:** Protected by Firebase Admin Auth + RBAC (`requireAdmin`), path allowlist prefix validation (`/` only, no `//`), and capped at 10 paths per call.
