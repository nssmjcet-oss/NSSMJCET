# Performance & Free-Tier Benchmark Report

All **Before** and **After** numbers below were measured locally against the same MongoDB Atlas dataset (`Cluster0`). Traffic projections are clearly separated from measured results.

## 1. Measured Before vs. After (Local Benchmarks)

### Image Transformations & Static Assets
| Metric | Before | After | Improvement |
|---|---|---|---|
| `/_next/image` refs on `/` | 41 | **0** | **−100%** |
| `/_next/image` refs on `/about` | 43 | **0** | **−100%** |
| `/_next/image` refs on `/volunteer` | 82 | **0** | **−100%** |
| `/_next/image` refs on `/events`, `/team`, `/gallery`, `/unit`, `/announcements`, `/contact` | 5–8 each | **0** | **−100%** |
| Global wallpaper (`nss-bg.png` → `nss-bg.webp`) | 372.0 KB | **8.4 KB** | **−97.7%** |
| `public/uploads/` bundled asset total (25 optimized files) | 3,165.2 KB | **1,717.0 KB** | **−45.8%** |
| Bundled photos in `LOCAL_EVENT_PHOTOS` | 18 (4 dupes) | **14 unique** | **−22.2% requests** |

### Public API Payloads & Caching
| Endpoint | Before Size / CC | After Size / CC | Size Change |
|---|---|---|---|
| `/api/content?pageId=hero` | 234.0 KB (`no-store`) | **1.6 KB** (`s-maxage=300`) | **−99.3%** |
| `/api/hero` | 234.0 KB (`s-maxage=3600`) | **1.4 KB** (`s-maxage=3600`) | **−99.4%** |
| `/api/announcements` | 86.7 KB (`base64=True`) | **4.5 KB** (`base64=False`, `s-maxage=600`) | **−94.8%** |
| `/api/events` | 142.0 KB (`s-maxage=1800`) | **144.0 KB** (`base64=False`, `s-maxage=1800`, `?v=`) | Same (added versioned URLs) |
| `/api/team/current` | 41.2 KB (`no-store`, `email` leaked) | **44.2 KB** (`s-maxage=3600`, `emailLeak=False`, `?v=`) | Now CDN-cached & PII-safe |
| `/api/team/archive` | 0.4 KB (`no-store`) | **0.4 KB** (`s-maxage=3600`) | Now CDN-cached |
| `/api/gallery` | 5.5 KB (`s-maxage=300`) | **5.5 KB** (`s-maxage=300`, client-cached) | Origin bypassed on repeat |
| `/api/stats` | 0.1 KB (`s-maxage=1800`) | **0.1 KB** (`s-maxage=1800`) | Cached + SWR |
| `/api/flagship` | 5.2 KB (`s-maxage=1800`) | **5.2 KB** (`s-maxage=1800`) | Zero Base64 from Atlas |
| `/api/developers` | 1.2 KB (`s-maxage=3600`) | **1.0 KB** (`s-maxage=3600`) | **−16.7%** |
| `/api/chairman` / `/api/program-officer` | 1.1 / 1.3 KB | **1.1 / 1.3 KB** (`s-maxage=3600`) | Zero Base64 from Atlas |
| `/api/governing-body` | 2.1 KB | **2.0 KB** (`s-maxage=3600`) | **−4.8%** |
| `/api/portals` | 1.8 KB (no header) | **1.8 KB** (`s-maxage=3600`) | Now CDN-cached |

### Public Route HTML Sizes (Build Output vs Dev Baseline)
| Route | Dev Baseline HTML | Prod Build HTML | Prod Response Time (warm local) |
|---|---|---|---|
| `/` | 45.3 KB | **43.1 KB** | 231 ms |
| `/about` | 44.3 KB | **41.2 KB** | 193 ms |
| `/unit` | 34.2 KB | **34.0 KB** | 172 ms |
| `/events` | 312.3 KB | **306.7 KB** | 580 ms |
| `/gallery` | 16.7 KB | **16.6 KB** | 83 ms |
| `/team` | 212.1 KB | **210.8 KB** | 353 ms |
| `/announcements` | 39.3 KB | **35.5 KB** | 101 ms |
| `/contact` | 35.1 KB | **34.8 KB** | 222 ms |
| `/volunteer` | 54.2 KB | **48.3 KB** | 225 ms |

*Not measured locally:* Production browser Core Web Vitals (`LCP`, `CLS`) and live Vercel Edge cache-hit ratios were not synthetically claimed here; inspect Vercel Speed Insights / Analytics after merging to `main`.

### Security & Cache-Control Verification
- `POST /api/revalidate` without auth → **`401 Unauthorized`** (previously unauthenticated).
- `/api/media/announcements/<id>?v=<ts>` → `200`, `Cache-Control: public, max-age=31536000, s-maxage=31536000, immutable`, `X-Content-Type-Options: nosniff`.
- `/api/media/announcements/<id>` (unversioned) → `200`, `Cache-Control: public, max-age=604800, s-maxage=2592000, stale-while-revalidate=86400`.
- `npm run lint` → Passed (`0` errors; `@next/next/no-img-element` warnings intentional).
- `npm run build` → Passed (`0` errors; 10 public API endpoints now build as static/ISR `○`).

## 2. Projected Monthly Consumption (Estimates — Not Guarantees)

**Assumptions:** Average cold visitor loads ~1.2 MB compressed HTML/JS/CSS + images (~300 KB wallpaper/hero/logo savings + lazy-loaded gallery/team/events); repeat visitor hits browser/session cache (~15–50 KB CDN revalidation); 100% CDN caching of `/api/*` & `/api/media/*` after warm-up; **0** `/_next/image` transformations.

| Daily Visitors | Monthly Visits | Est. Fast Data Transfer (limit: 100 GB) | Est. Image Transforms (limit: 5K) | Est. Origin Transfer (limit: 10 GB) | Est. Risk Level |
|---|---|---|---|---|---|
| **100 / day** | ~3,000 | ~2–4 GB (2–4%) | **0** (0%) | ~0.2–0.5 GB (2–5%) | Very Low |
| **500 / day** | ~15,000 | ~10–18 GB (10–18%) | **0** (0%) | ~0.6–1.2 GB (6–12%) | Low |
| **1,000 / day** | ~30,000 | ~20–36 GB (20–36%) | **0** (0%) | ~1.0–2.0 GB (10–20%) | Low–Moderate |
| **5,000 / day** | ~150,000 | ~90–160 GB | **0** (0%) | ~3–6 GB (30–60%) | **High (egress limit risk)** |

### Event Spikes
- **Volunteer registration drives / major college events:** CDN absorbs read traffic, while `lib/rate-limit.js` absorbs per-instance burst POSTs. **Watch Atlas connections** if >50 concurrent serverless lambdas execute dynamic POSTs simultaneously (max 2 sockets/lambda).
- **Certificate distribution / viral links:** If a single day exceeds ~3,000–5,000 heavy gallery visits, Vercel Hobby **100 GB egress** or Atlas **10 GB / 7-day transfer** can be pressured.
- *Disclaimer:* Free tiers cannot guarantee unlimited availability. Monitor dashboards at 50% / 70% / 85% / 95% thresholds.
