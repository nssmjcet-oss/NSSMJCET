import { DATA_IMAGE_SENTINEL } from './media-url';

/**
 * Builds a MongoDB aggregation expression that evaluates inside Atlas whether
 * a string field holds a Base64 data URL. If so, Atlas returns the 14-byte
 * DATA_IMAGE_SENTINEL instead of transferring 50-250 KB of Base64 text.
 *
 * @param {string|Object} fieldExpr - e.g. '$image' or { $ifNull: ['$photo', '$image'] }
 * @param {boolean} [matchAnyDataUrl=false] - match any '^data:' instead of '^data:image'
 */
export function mediaFieldExpr(fieldExpr, matchAnyDataUrl = false) {
    const prefix = matchAnyDataUrl ? 'data:' : 'data:image';
    return {
        $let: {
            vars: {
                raw: { $ifNull: [fieldExpr, ''] },
            },
            in: {
                $cond: [
                    {
                        $and: [
                            { $eq: [{ $type: '$$raw' }, 'string'] },
                            { $regexMatch: { input: '$$raw', regex: `^${prefix}` } },
                        ],
                    },
                    DATA_IMAGE_SENTINEL,
                    '$$raw',
                ],
            },
        },
    };
}

/**
 * Builds a MongoDB aggregation expression that extracts only the first element
 * of an images array and replaces Base64 data URLs with DATA_IMAGE_SENTINEL.
 */
export function firstImageCoverExpr(arrayField = '$images') {
    const firstItem = {
        $arrayElemAt: [
            { $cond: [{ $isArray: arrayField }, arrayField, []] },
            0,
        ],
    };
    return {
        $cond: [
            { $eq: [{ $type: firstItem }, 'string'] },
            [mediaFieldExpr(firstItem)],
            [],
        ],
    };
}

/**
 * Standard CDN cache headers for public read-only JSON responses.
 */
export function publicCacheHeaders(sMaxAge = 1800, staleWhileRevalidate = 86400) {
    const value = `public, s-maxage=${sMaxAge}, stale-while-revalidate=${staleWhileRevalidate}`;
    return {
        'Cache-Control': value,
        'CDN-Cache-Control': value,
        'Vercel-CDN-Cache-Control': value,
    };
}
