import { toMediaUrl } from '@/lib/media-url';
import { mediaFieldExpr, publicCacheHeaders } from '@/lib/media-projection';
import { NextResponse } from 'next/server';
import connectToDatabase from '@/lib/mongodb';
import { GoverningBody } from '@/lib/models';

export const revalidate = 3600;

export async function GET() {
    try {
        await connectToDatabase();
        const data = await GoverningBody.aggregate([
            { $sort: { order: 1 } },
            { $limit: 50 },
            {
                $project: {
                    _id: 1,
                    name: 1,
                    role: 1,
                    position: 1,
                    designation: 1,
                    order: 1,
                    linkedin: 1,
                    quote: 1,
                    updatedAt: 1,
                    photo: mediaFieldExpr({ $ifNull: ['$photo', '$image'] }),
                },
            },
        ]);
        const members = data.map(doc => ({
            ...doc,
            photo: toMediaUrl('governing-body', doc._id, doc.photo, '', doc.updatedAt),
            id: doc._id,
        }));
        return NextResponse.json({ members }, {
            status: 200,
            headers: publicCacheHeaders(3600, 86400),
        });
    } catch (error) {
        console.error('Error fetching governing body:', error);
        return NextResponse.json({ members: [] }, { status: 500 });
    }
}
