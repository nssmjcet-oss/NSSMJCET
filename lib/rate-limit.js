/**
 * Lightweight, zero-DB-write rate limiter for public form/mutation endpoints.
 *
 * NOTE: On serverless platforms (Vercel), memory is scoped per warm instance.
 * This absorbs burst abuse on warm lambdas without writing to MongoDB on every
 * request or introducing paid external stores (e.g., Redis). Pair with Vercel
 * Firewall / Bot Protection rules on the dashboard for global enforcement.
 */

const buckets = new Map();
const MAX_BUCKETS = 2000;

function cleanup(now) {
    if (buckets.size <= MAX_BUCKETS) return;
    for (const [key, entry] of buckets.entries()) {
        if (now >= entry.resetAt) buckets.delete(key);
    }
    if (buckets.size > MAX_BUCKETS) {
        const overflow = buckets.size - MAX_BUCKETS;
        let removed = 0;
        for (const key of buckets.keys()) {
            buckets.delete(key);
            if (++removed >= overflow) break;
        }
    }
}

export function getClientIp(request) {
    const forwarded = request.headers.get('x-forwarded-for');
    if (forwarded) return forwarded.split(',')[0].trim();
    return request.headers.get('x-real-ip') || 'unknown';
}

/**
 * Checks whether the given key is within its request quota.
 * @returns {{ allowed: boolean, remaining: number, retryAfterSec: number }}
 */
export function checkRateLimit(key, { max = 5, windowMs = 10 * 60 * 1000 } = {}) {
    const now = Date.now();
    cleanup(now);

    const entry = buckets.get(key);
    if (!entry || now >= entry.resetAt) {
        buckets.set(key, { count: 1, resetAt: now + windowMs });
        return { allowed: true, remaining: Math.max(0, max - 1), retryAfterSec: 0 };
    }

    if (entry.count >= max) {
        return {
            allowed: false,
            remaining: 0,
            retryAfterSec: Math.max(1, Math.ceil((entry.resetAt - now) / 1000)),
        };
    }

    entry.count += 1;
    return { allowed: true, remaining: Math.max(0, max - entry.count), retryAfterSec: 0 };
}

export function clampString(value, maxLen = 500) {
    if (typeof value !== 'string') return '';
    return value.trim().slice(0, maxLen);
}
