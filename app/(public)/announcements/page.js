import { toMediaUrl } from '@/lib/media-url';
import { mediaFieldExpr } from '@/lib/media-projection';
import connectToDatabase from '@/lib/mongodb';
import { Announcement } from '@/lib/models';
import AnnouncementsClient from './AnnouncementsClient';

export const metadata = {
    title: 'Announcements - NSS MJCET',
    description: 'Latest announcements, notices, and updates from NSS MJCET.',
    alternates: {
        canonical: 'https://www.nssmjcet.in/announcements',
    },
    openGraph: {
        title: 'NSS MJCET Announcements',
        description: 'Latest announcements, notices, and updates from NSS MJCET.',
        url: 'https://www.nssmjcet.in/announcements',
    },
};

// Revalidate announcements page every 10 minutes (purged immediately on admin edits)
export const revalidate = 600;

async function getAnnouncements() {
    try {
        await connectToDatabase();
        const docs = await Announcement.aggregate([
            { $match: { isActive: { $ne: false } } },
            { $sort: { createdAt: -1 } },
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

        return docs.map(doc => {
            const id = doc._id?.toString() || doc._id;
            const imageUrl = toMediaUrl('announcements', id, doc.imageUrl, '', doc.updatedAt);
            const serialized = {
                ...doc,
                imageUrl,
                id,
                _id: id,
                createdAt: doc.createdAt instanceof Date ? doc.createdAt.toISOString() : (doc.createdAt || null),
                updatedAt: doc.updatedAt instanceof Date ? doc.updatedAt.toISOString() : (doc.updatedAt || null),
            };
            return JSON.parse(JSON.stringify(serialized));
        });
    } catch (error) {
        console.error('Error fetching announcements:', error);
        return [];
    }
}

export default async function AnnouncementsPage() {
    const announcements = await getAnnouncements();
    return <AnnouncementsClient initialAnnouncements={announcements} />;
}
