/**
 * Sentinel returned by MongoDB projections (see lib/media-projection.js)
 * when a field stores a Base64 data:image string, avoiding transferring
 * megabytes of image data over the network just to build a media URL.
 */
export const DATA_IMAGE_SENTINEL = '__DATA_IMAGE__';

/**
 * Converts a Date/ISO string/number into a compact numeric version token.
 * Never falls back to Date.now() so URLs stay stable for CDN caching.
 */
export function getVersionToken(updatedAt) {
    if (!updatedAt) return '';
    const ms = updatedAt instanceof Date ? updatedAt.getTime() : Date.parse(updatedAt);
    return Number.isFinite(ms) && ms > 0 ? String(Math.floor(ms / 1000)) : '';
}

function appendQuery(base, extraQuery, version) {
    const params = [];
    if (extraQuery) {
        const cleaned = extraQuery.startsWith('?') ? extraQuery.slice(1) : extraQuery;
        if (cleaned) params.push(cleaned);
    }
    if (version) {
        params.push(`v=${version}`);
    }
    return params.length ? `${base}?${params.join('&')}` : base;
}

/**
 * Transforms Base64 data URLs (or DATA_IMAGE_SENTINEL) into lightweight
 * edge-cached /api/media/... URLs. Keeps external URLs and local paths untouched.
 */
export function toMediaUrl(type, id, value, extraQuery = '', version = '') {
    if (!value || typeof value !== 'string') return value || '';
    if (value === DATA_IMAGE_SENTINEL || value.startsWith('data:image')) {
        return appendQuery(`/api/media/${type}/${id}`, extraQuery, getVersionToken(version) || (typeof version === 'string' && /^\d+$/.test(version) ? version : ''));
    }
    return value;
}

/**
 * Helper for team portrait URLs served by /api/team/image/[id].
 */
export function toTeamImageUrl(id, value, updatedAt) {
    if (!value || typeof value !== 'string') return '';
    if (value === DATA_IMAGE_SENTINEL || value.startsWith('data:')) {
        const v = getVersionToken(updatedAt);
        return v ? `/api/team/image/${id}?v=${v}` : `/api/team/image/${id}`;
    }
    return value;
}
