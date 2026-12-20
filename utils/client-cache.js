/**
 * CLIENT-SIDE CACHE, REQUEST DEDUPLICATION & STALE-ON-ERROR FALLBACK
 *
 * Solves:
 * 1. Duplicate in-flight requests (e.g. Home + EventSlider both requesting /api/events)
 * 2. Instant tab-switching & back/forward navigation without hitting Vercel/MongoDB
 * 3. Bounded memory cache so long-lived tabs never leak memory
 * 4. Graceful stale fallback when network/API encounters temporary 429/5xx/offline errors
 */

const memoryCache = new Map();
const inFlightRequests = new Map();

const DEFAULT_TTL_MS = 10 * 60 * 1000; // 10 minutes default for public content
const MAX_MEMORY_ENTRIES = 80;
const MAX_SESSION_BYTES = 450000;

function setMemoryEntry(key, entry) {
    if (memoryCache.has(key)) memoryCache.delete(key);
    memoryCache.set(key, entry);
    while (memoryCache.size > MAX_MEMORY_ENTRIES) {
        const oldestKey = memoryCache.keys().next().value;
        memoryCache.delete(oldestKey);
    }
}

function readSessionEntry(key) {
    if (typeof window === 'undefined' || !window.sessionStorage) return null;
    try {
        const raw = sessionStorage.getItem(key);
        if (!raw) return null;
        return JSON.parse(raw);
    } catch {
        return null;
    }
}

/**
 * Centralized fetch with memory + sessionStorage caching, request deduplication,
 * and stale fallback on transient errors.
 *
 * @param {string} url - Target API URL
 * @param {Object} options - Fetch options & cache options
 * @param {number} [options.ttlMs=600000] - Cache validity time in ms (default 10 mins)
 * @param {boolean} [options.bypassCache=false] - Force network fetch
 * @param {boolean} [options.staleOnError=true] - Return stale cached data on network/5xx errors
 * @returns {Promise<any>}
 */
export async function fetchWithCache(url, options = {}) {
    const {
        ttlMs = DEFAULT_TTL_MS,
        bypassCache = false,
        staleOnError = true,
        ...fetchOptions
    } = options;
    const cacheKey = `nss_cache_${url}`;
    const now = Date.now();
    let staleEntry = null;

    // 1. Check in-memory cache
    if (!bypassCache && memoryCache.has(cacheKey)) {
        const item = memoryCache.get(cacheKey);
        if (now < item.expiresAt) {
            return item.data;
        }
        staleEntry = item;
    }

    // 2. Check sessionStorage (browser-side only)
    if (!bypassCache && !staleEntry) {
        const parsed = readSessionEntry(cacheKey);
        if (parsed) {
            if (now < parsed.expiresAt) {
                setMemoryEntry(cacheKey, parsed);
                return parsed.data;
            }
            staleEntry = parsed;
        }
    }

    // 3. Deduplicate in-flight requests
    if (inFlightRequests.has(cacheKey)) {
        return inFlightRequests.get(cacheKey);
    }

    // 4. Perform actual network request
    const requestPromise = (async () => {
        try {
            const res = await fetch(url, {
                ...fetchOptions,
                headers: {
                    Accept: 'application/json',
                    ...(fetchOptions.headers || {}),
                },
            });

            if (!res.ok) {
                throw new Error(`HTTP error ${res.status} fetching ${url}`);
            }

            const data = await res.json();
            const cacheEntry = { data, expiresAt: Date.now() + ttlMs };

            setMemoryEntry(cacheKey, cacheEntry);

            if (typeof window !== 'undefined' && window.sessionStorage) {
                try {
                    const serialized = JSON.stringify(cacheEntry);
                    if (serialized.length < MAX_SESSION_BYTES) {
                        sessionStorage.setItem(cacheKey, serialized);
                    }
                } catch {
                    // Ignore quota exceeded
                }
            }

            return data;
        } catch (err) {
            if (staleOnError && staleEntry?.data !== undefined) {
                return staleEntry.data;
            }
            throw err;
        } finally {
            inFlightRequests.delete(cacheKey);
        }
    })();

    inFlightRequests.set(cacheKey, requestPromise);
    return requestPromise;
}

/**
 * Invalidate a specific cache entry or all cache entries
 * @param {string} [url] - Specific URL to clear, or omit to clear all
 */
export function invalidateCache(url) {
    if (url) {
        const cacheKey = `nss_cache_${url}`;
        memoryCache.delete(cacheKey);
        if (typeof window !== 'undefined' && window.sessionStorage) {
            try { sessionStorage.removeItem(cacheKey); } catch {}
        }
    } else {
        memoryCache.clear();
        if (typeof window !== 'undefined' && window.sessionStorage) {
            try {
                Object.keys(sessionStorage)
                    .filter(k => k.startsWith('nss_cache_'))
                    .forEach(k => sessionStorage.removeItem(k));
            } catch {}
        }
    }
}
