import { toMediaUrl } from '@/lib/media-url';
import { mediaFieldExpr, publicCacheHeaders } from '@/lib/media-projection';
import { NextResponse } from 'next/server';
import connectToDatabase from '@/lib/mongodb';
import { Flagship } from '@/lib/models';

export const revalidate = 1800;

const flagshipProjection = {
    _id: 1,
    title: 1,
    short_title: 1,
    shortTitle: 1,
    description: 1,
    tag: 1,
    tagline: 1,
    linkedEventId: 1,
    order: 1,
    slug: 1,
    status: 1,
    accentColor: 1,
    animationPreset: 1,
    interactiveTypography: 1,
    updatedAt: 1,
    createdAt: 1,
    about: 1,
    highlights: 1,
    winners: 1,
    location: 1,
    date: 1,
    image: mediaFieldExpr('$image'),
    heroImage: mediaFieldExpr('$heroImage'),
};

export async function GET(request) {
    try {
        await connectToDatabase();
        const { searchParams } = new URL(request.url);
        const slug = searchParams.get('slug');
        const id = searchParams.get('id');
        const status = searchParams.get('status');

        if (slug || id) {
            const match = slug ? { slug: String(slug).slice(0, 128) } : { _id: String(id).slice(0, 64) };
            const docs = await Flagship.aggregate([
                { $match: match },
                { $limit: 1 },
                { $project: flagshipProjection },
            ]);
            const doc = docs[0];
            if (!doc) {
                return NextResponse.json({ error: 'Initiative not found' }, { status: 404 });
            }
            return NextResponse.json({
                initiative: {
                    ...doc,
                    image: toMediaUrl('flagship', doc._id, doc.image, '', doc.updatedAt),
                    heroImage: toMediaUrl('flagship', doc._id, doc.heroImage, '', doc.updatedAt),
                    id: doc._id,
                }
            }, {
                headers: publicCacheHeaders(1800, 86400),
            });
        }

        const match = status ? { status: String(status).slice(0, 32) } : {};
        const docs = await Flagship.aggregate([
            { $match: match },
            { $sort: { order: 1, createdAt: 1 } },
            { $limit: 30 },
            { $project: flagshipProjection },
        ]);
        const flagships = docs.map(d => ({
            ...d,
            image: toMediaUrl('flagship', d._id, d.image, '', d.updatedAt),
            heroImage: toMediaUrl('flagship', d._id, d.heroImage, '', d.updatedAt),
            id: d._id,
        }));
        return NextResponse.json({ flagships }, {
            headers: publicCacheHeaders(1800, 86400),
        });
    } catch (err) {
        return NextResponse.json({ error: 'Failed to fetch initiatives' }, { status: 500 });
    }
}
