# Free-Tier Limits & Alert Thresholds

All figures verified against official documentation as of December 2026. Re-check provider dashboards quarterly because free-tier quotas can change.

## 1. Vercel Hobby Plan (Non-Commercial Only)
- **Billing behavior:** Pauses features on limit hit rather than charging overages.
- **Image Optimization Transformations:** **5,000 / month** (Baseline before fix: **3.3K = 66%** → Target after `unoptimized: true`: **~0 / month**).
- **Image Optimization Cache Writes / Reads:** **100K / 300K** per month.
- **Fluid Active CPU:** **4 hours / month** (Baseline: 58m 20s = 24%).
- **Fluid Provisioned Memory:** **360 GB-hrs / month** (Baseline: 8.7 GB-hrs = 2.4%).
- **Fast Origin Transfer:** **10 GB / month** (Baseline: 1.84 GB = 18.4%).
- **Fast Data Transfer (egress):** **100 GB / month** (Baseline: 2.18 GB = 2.2%).
- **CDN Requests:** **1,000,000 / month** (Baseline: 43K = 4.3%).
- **Function Invocations:** **1,000,000 / month** (Baseline: 26K = 2.6%).
- **ISR Reads:** **1,000,000 / month** (Baseline: 8K = 0.8%).

## 2. MongoDB Atlas M0 Free Cluster
- **Storage:** **512 MB** (uncompressed data + indexes; prior screenshot showed **61.84 MB = 12%**).
- **Concurrent Connections:** **500** max shared across all clients (local dev + Vercel lambdas).
  - Pool tuned in `lib/mongodb.js` (`maxPoolSize: 2`, `minPoolSize: 0`, `maxIdleTimeMS: 5000`, `waitQueueTimeoutMS: 5000`).
- **Throughput:** ~100 CRUD ops/sec.
- **Network Transfer:** 10 GB in + 10 GB out per rolling 7 days.
- **Inactivity:** Pauses after 30 days with zero connections.

## 3. Firebase Spark Plan (No-Cost, No Credit Card)
- **Used services:** Firebase Authentication (admin login) + Admin SDK ID-token verification (`lib/server-auth.js`).
- **Firestore:** 1 GiB storage, 50,000 reads/day, 20,000 writes/day, 20,000 deletes/day (only touched in legacy `/debug-auth`, zero public page reads).
- **Cloud Storage:** **NOT enabled / NOT used.** Cloud Storage for Firebase requires the Blaze plan (billing account on file). Do not enable Blaze.

## 4. Recommended Warning Thresholds

| Usage % | Action Level | Steps |
|---|---|---|
| **50%** | Review | Check which route/asset drove consumption in Vercel Analytics/Logs or Atlas Metrics. |
| **70%** | Investigate | Check for bot traffic, unversioned image fetches, oversized uploads, or stalled deployments. |
| **85%** | Preventive Action | Tighten `revalidate` windows, compress largest uploaded event/gallery photos, pause non-essential local dev servers against prod DB, enable Vercel Firewall rate rules. |
| **95%** | Emergency Conservation | Stop all local dev servers pointing to Atlas, archive old high-res Base64 duplicates after backup, temporarily serve static fallback pages if under spike. |

*Alerts notify you of spikes; they are not enforceable spending caps outside Hobby/Spark hard pauses.*
