import { toMediaUrl } from '@/lib/media-url';
import { mediaFieldExpr, publicCacheHeaders } from '@/lib/media-projection';
import { NextResponse } from 'next/server';
import connectToDatabase from '@/lib/mongodb';
import { Announcement } from '@/lib/models';

export const revalidate = 600;

export async function GET() {
    try {
        await connectToDatabase();
        const announcementsData = await Announcement.aggregate([
            { $match: { isActive: true } },
            { $sort: { priority: -1, createdAt: -1 } },
            { $limit: 50 },
            {
                $project: {
                    _id: 1,
                    title: 1,
                    content: 1,
                    priority: 1,
                    category: 1,
                    expiryDate: 1,
                    isActive: 1,
                    createdAt: 1,
                    updatedAt: 1,
                    imageUrl: mediaFieldExpr({ $ifNull: ['$imageUrl', '$image'] }),
                },
            },
        ]);

        const announcements = announcementsData.map(doc => {
            const id = doc._id?.toString() || doc._id;
            return {
                ...doc,
                imageUrl: toMediaUrl('announcements', id, doc.imageUrl, '', doc.updatedAt),
                id,
            };
        });

        return NextResponse.json({ announcements }, {
            status: 200,
            headers: publicCacheHeaders(600, 86400),
        });
    } catch (error) {
        console.error('Announcements GET error:', error);
        return NextResponse.json(
            { error: 'Failed to fetch announcements' },
            { status: 500 }
        );
    }
}
