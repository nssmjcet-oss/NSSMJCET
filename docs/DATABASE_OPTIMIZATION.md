# MongoDB Atlas Optimization Guide

Cluster tier: **M0 Free** (`512 MB` storage, `500` concurrent connections).

## Connection Pooling (`lib/mongodb.js`)
- Global cache survives Next.js hot reloads and warm serverless invocations.
- `readyState` handling:
  - `1` (connected): reuses existing connection.
  - `2` (connecting): awaits `cached.promise` instead of spawning duplicate sockets.
  - `0` / `3` (disconnected/disconnecting): resets cache and reconnects cleanly.
- Limits tuned for M0 shared across Vercel lambdas:
  - `maxPoolSize: 2`
  - `minPoolSize: 0`
  - `maxIdleTimeMS: 5000`
  - `waitQueueTimeoutMS: 5000`
  - `socketTimeoutMS: 30000`
  - `serverSelectionTimeoutMS: 5000`
  - `bufferCommands: false`

## Zero-Base64-Over-Wire Projections (`lib/media-projection.js`)
Previously, MongoDB queries like `Content.findOne({ _id: 'hero' })` and `Announcement.find()` transmitted full Base64 strings (84 KB – 238 KB per doc) from Atlas to Vercel on every origin call.

Now public APIs and Server Components use MongoDB aggregation pipelines with:
- `mediaFieldExpr('$image')` — checks `^data:image` inside Atlas and returns the 14-byte sentinel `__DATA_IMAGE__` instead of 50–250 KB strings.
- `firstImageCoverExpr('$images')` — slices only index `0` of event galleries and strips Base64 inside Atlas.
- Explicit `.limit()` caps on every public listing (`events: 100`, `announcements: 50`, `team: 200`, `flagships: 30`, `developers: 30`, `governing-body: 50`, `portals: 50`).
- `.lean()` on all read-only Mongoose queries.
- Omitted personal `email` field from public `/team`, `/api/team/current`, and `/api/team/archive` responses.

## Indexes & Safety
Existing indexes in `lib/models.js` cover primary query patterns (`events.status+date`, `team.academicYear+role+order`, `gallery.isHidden+order+date`, `announcements.isActive+priority+createdAt`). No destructive schema changes, deletions, or unapproved migrations were executed.

## Storage Sustainability (Base64 Audit)
Because Firebase Storage requires the paid Blaze plan, admin-uploaded images are stored as Base64 strings inside MongoDB (`61.84 MB / 512 MB = 12%` at last Atlas snapshot).
- Monitor Atlas storage at **50% (256 MB)** and **70% (358 MB)**.
- To keep storage flat without paying, periodically compress older event/gallery photos (only after creating a full backup & dry-run verification script) and enforce strict admin upload caps (`700 KB` full / `60 KB` thumb).
- Do **not** run local dev servers continuously while diagnosing production Atlas connection spikes.
