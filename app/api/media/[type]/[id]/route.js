import { NextResponse } from 'next/server';
import connectToDatabase from '@/lib/mongodb';
import {
    Event,
    Announcement,
    Developer,
    Team,
    Chairman,
    ProgramOfficer,
    GoverningBody,
    Flagship,
    GalleryItem,
    Content
} from '@/lib/models';

export const revalidate = 2592000;

const ALLOWED_TYPES = new Set([
    'events',
    'gallery',
    'announcements',
    'flagship',
    'governing-body',
    'developers',
    'chairman',
    'program-officer',
    'team',
    'content',
]);

function buildMediaCacheHeaders(isVersioned) {
    // Only mark URLs immutable when versioned with ?v=<updatedAt>.
    if (isVersioned) {
        return {
            'Cache-Control': 'public, max-age=31536000, s-maxage=31536000, immutable',
            'CDN-Cache-Control': 'public, s-maxage=31536000, immutable',
            'Vercel-CDN-Cache-Control': 'public, s-maxage=31536000, immutable',
        };
    }
    return {
        'Cache-Control': 'public, max-age=604800, s-maxage=2592000, stale-while-revalidate=86400',
        'CDN-Cache-Control': 'public, s-maxage=2592000, stale-while-revalidate=86400',
        'Vercel-CDN-Cache-Control': 'public, s-maxage=2592000, stale-while-revalidate=86400',
    };
}

function serveDataUrl(dataUrl, request, isVersioned) {
    if (!dataUrl || typeof dataUrl !== 'string') {
        return new Response('Image not found', {
            status: 404,
            headers: { 'Cache-Control': 'public, s-maxage=300' },
        });
    }

    // 1. Data URL (Base64)
    if (dataUrl.startsWith('data:')) {
        const matches = dataUrl.match(/^data:(image\/[a-zA-Z0-9+.-]+);base64,(.+)$/);
        if (matches && matches.length === 3) {
            const contentType = matches[1];
            const buffer = Buffer.from(matches[2], 'base64');
            return new Response(buffer, {
                status: 200,
                headers: {
                    'Content-Type': contentType,
                    'X-Content-Type-Options': 'nosniff',
                    ...buildMediaCacheHeaders(isVersioned),
                },
            });
        }
    }

    // 2. Absolute URL (http / https)
    if (dataUrl.startsWith('http://') || dataUrl.startsWith('https://')) {
        return NextResponse.redirect(dataUrl, 307);
    }

    // 3. Local relative path
    if (dataUrl.startsWith('/')) {
        return NextResponse.redirect(new URL(dataUrl, request.url), 307);
    }

    return new Response('Invalid image format', { status: 404 });
}

export async function GET(request, { params }) {
    try {
        const { type, id } = await params;
        if (!type || !id || !ALLOWED_TYPES.has(type) || id.length > 64) {
            return new Response('Invalid parameters', { status: 400 });
        }

        const { searchParams } = new URL(request.url);
        const isVersioned = /^\d{6,15}$/.test(searchParams.get('v') || '');
        await connectToDatabase();

        let dataUrl = null;

        switch (type) {
            case 'events': {
                const rawIdx = parseInt(searchParams.get('index') || '0', 10);
                const idx = Number.isFinite(rawIdx) && rawIdx >= 0 && rawIdx < 50 ? rawIdx : 0;
                const doc = await Event.findById(id, { images: { $slice: [idx, 1] } }).lean();
                if (doc && Array.isArray(doc.images)) {
                    dataUrl = doc.images[0] || null;
                }
                break;
            }
            case 'gallery': {
                const isThumb = searchParams.get('thumb') === '1' || searchParams.get('thumb') === 'true';
                const projection = isThumb ? { thumbnail: 1, image: 1 } : { image: 1 };
                const doc = await GalleryItem.findById(id, projection).lean();
                if (doc) {
                    dataUrl = isThumb ? (doc.thumbnail || doc.image) : doc.image;
                }
                break;
            }
            case 'announcements': {
                const doc = await Announcement.findById(id, { imageUrl: 1, image: 1 }).lean();
                if (doc) dataUrl = doc.imageUrl || doc.image;
                break;
            }
            case 'flagship': {
                const doc = await Flagship.findById(id, { image: 1, heroImage: 1 }).lean();
                if (doc) dataUrl = doc.heroImage || doc.image;
                break;
            }
            case 'governing-body': {
                const doc = await GoverningBody.findById(id, { photo: 1, image: 1 }).lean();
                if (doc) dataUrl = doc.photo || doc.image;
                break;
            }
            case 'developers': {
                const doc = await Developer.findById(id, { image: 1 }).lean();
                if (doc) dataUrl = doc.image;
                break;
            }
            case 'chairman': {
                const doc = await Chairman.findById(id, { photo: 1 }).lean();
                if (doc) dataUrl = doc.photo;
                break;
            }
            case 'program-officer': {
                const doc = await ProgramOfficer.findById(id, { photo: 1 }).lean();
                if (doc) dataUrl = doc.photo;
                break;
            }
            case 'team': {
                const doc = await Team.findById(id, { image: 1 }).lean();
                if (doc) dataUrl = doc.image;
                break;
            }
            case 'content': {
                const doc = await Content.findById(id, { image: 1 }).lean();
                if (doc) dataUrl = doc.image;
                break;
            }
            default:
                return new Response('Unknown resource type', { status: 400 });
        }

        return serveDataUrl(dataUrl, request, isVersioned);
    } catch (err) {
        console.error('Media route error:', err);
        return new Response('Internal error', { status: 500 });
    }
}
