import { NextResponse } from 'next/server';
import connectToDatabase from '@/lib/mongodb';
import { Content } from '@/lib/models';
import { toMediaUrl } from '@/lib/media-url';
import { mediaFieldExpr, publicCacheHeaders } from '@/lib/media-projection';

export const revalidate = 3600;

export async function GET() {
    try {
        await connectToDatabase();
        const docs = await Content.aggregate([
            { $match: { _id: 'hero' } },
            { $limit: 1 },
            {
                $project: {
                    _id: 1,
                    title: 1,
                    subtitle: 1,
                    content: 1,
                    motto: 1,
                    volunteers: 1,
                    events: 1,
                    serviceHours: 1,
                    updatedAt: 1,
                    image: mediaFieldExpr('$image'),
                },
            },
        ]);
        const hero = docs[0]
            ? { ...docs[0], image: toMediaUrl('content', docs[0]._id, docs[0].image, '', docs[0].updatedAt) }
            : {};
        return NextResponse.json({ hero }, {
            headers: publicCacheHeaders(3600, 86400),
        });
    } catch (error) {
        return NextResponse.json({ error: 'Failed to fetch hero content' }, { status: 500 });
    }
}
