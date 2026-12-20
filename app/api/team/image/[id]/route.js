import connectToDatabase from '@/lib/mongodb';
import { Team } from '@/lib/models';
import { NextResponse } from 'next/server';

export const revalidate = 2592000;

function buildCacheHeaders(isVersioned) {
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

export async function GET(request, { params }) {
    try {
        const { id } = await params;
        if (!id || id.length > 64) {
            return new Response('Invalid ID', { status: 400 });
        }

        const { searchParams } = new URL(request.url);
        const isVersioned = /^\d{6,15}$/.test(searchParams.get('v') || '');

        await connectToDatabase();
        const member = await Team.findById(id, { image: 1 }).lean();

        if (!member || !member.image) {
            return new Response('Image not found', {
                status: 404,
                headers: { 'Cache-Control': 'public, s-maxage=300' },
            });
        }

        const dataUrl = member.image;

        // Case 1: Base64 data URL (image/* only)
        if (typeof dataUrl === 'string' && dataUrl.startsWith('data:')) {
            const matches = dataUrl.match(/^data:(image\/[a-zA-Z0-9+.-]+);base64,(.+)$/);
            if (matches && matches.length === 3) {
                const contentType = matches[1];
                const buffer = Buffer.from(matches[2], 'base64');
                return new Response(buffer, {
                    status: 200,
                    headers: {
                        'Content-Type': contentType,
                        'X-Content-Type-Options': 'nosniff',
                        ...buildCacheHeaders(isVersioned),
                    },
                });
            }
        }

        // Case 2: External HTTP/HTTPS URL
        if (typeof dataUrl === 'string' && (dataUrl.startsWith('http://') || dataUrl.startsWith('https://'))) {
            return NextResponse.redirect(dataUrl, 307);
        }

        // Case 3: Relative path
        if (typeof dataUrl === 'string' && dataUrl.startsWith('/')) {
            return NextResponse.redirect(new URL(dataUrl, request.url), 307);
        }

        return new Response('Invalid image data', { status: 404 });
    } catch (error) {
        console.error('Error serving team image:', error);
        return new Response('Internal Server Error', { status: 500 });
    }
}
