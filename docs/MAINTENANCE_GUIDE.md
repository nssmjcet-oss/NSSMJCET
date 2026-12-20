# Maintenance Guide for NSS Technical Captains

Everything runs on **₹0/month** free tiers. Follow these checks so future batches keep it stable and free.

## Monthly 10-Minute Checklist
1. **Vercel Dashboard → Usage:**
   - Check `Image Optimization Transformations` (should stay near **0 / 5K**).
   - Check `Fast Origin Transfer` (< 7 GB / 10 GB), `Fast Data Transfer` (< 70 GB / 100 GB), `Fluid Active CPU` (< 2.8 h / 4 h).
2. **MongoDB Atlas → Cluster0:**
   - Check **Data size** (< 350 MB / 512 MB).
   - Check **Connections** (normally < 30 / 500 during quiet periods).
3. **Firebase Console → Usage:**
   - Confirm project remains on **Spark (No-cost)** plan.
   - Verify **Auth** sign-ins work and **Storage** stays unused/disabled.
4. **Git Hygiene:**
   - Batch UI edits onto a dev branch and push **once** to minimize unnecessary Vercel builds.
   - Never commit `.env.local`, `service-account.json`, `.next*`, or `_backup*`/`_recovery_*`.

## Adding or Optimizing Static Assets
1. Put original images inside `_backup_public_assets/` first (gitignored).
2. Add or replace images in `public/uploads/`.
3. Run:
   ```powershell
   node scripts/optimize-static-assets.mjs
   ```
4. Never use unoptimized multi-MB PNGs for full-bleed backgrounds — convert to WebP (`nss-bg.webp` is 8.4 KB vs 372 KB PNG).

## When Admin Changes Don't Appear Immediately
- Public pages cache for 5–60 min on the CDN. Admin mutations automatically trigger `revalidatePath`.
- If a stale CDN entry persists, sign into `/admin` and save the item once more (or trigger authenticated `POST /api/revalidate` with `Authorization: Bearer <idToken>`).
- For browser-cached images or CSS during development, press `Ctrl+Shift+R`.

## Troubleshooting Common Incidents
- **`MongoWaitQueueTimeoutError` or Atlas connections spike:**
  1. Stop any local `npm run dev` terminals connected to the production `.env.local` URI.
  2. Check Atlas → `Cluster0` → **Metrics → Connections** to confirm count drops.
  3. Confirm `lib/mongodb.js` still uses `maxPoolSize: 2, minPoolSize: 0`.
- **`EINVAL: readlink` on Windows / OneDrive:**
  - Delete `.next` before rebuilding: `Remove-Item -Recurse -Force ".next"; npm run build`.
- **Bot / Spam Flood on Contact or Volunteer Forms:**
  - In Vercel Dashboard → **Firewall**, add a free rate-limit rule or Attack Challenge Mode on `/api/contact` and `/api/volunteer/register`.

## Emergency Rollback
- Previous production commit before this optimization branch: `82ba0fd` (MongoDB hotfix on `main`) and `6a59a69` (pre-hotfix).
- Pre-optimization approved redesign checkpoint on `feat/nss-2.0-optimized`: `6a33297`.
- Original uncompressed `public/uploads/` assets: `_backup_public_assets/` (local).
- Revert command (safe, preserves history): `git revert <commit-hash>`.
