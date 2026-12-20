import { toMediaUrl } from '@/lib/media-url';
import { firstImageCoverExpr, publicCacheHeaders } from '@/lib/media-projection';
import { NextResponse } from 'next/server';
import connectToDatabase from '@/lib/mongodb';
import { Event } from '@/lib/models';

export const revalidate = 1800;

export async function GET(request) {
    try {
        await connectToDatabase();
        const { searchParams } = new URL(request.url);
        const eventId = searchParams.get('id');

        // Detail view for a single event (returns full gallery)
        if (eventId) {
            if (typeof eventId !== 'string' || eventId.length > 64) {
                return NextResponse.json({ error: 'Invalid event ID' }, { status: 400 });
            }
            const eventDoc = await Event.findById(eventId).lean();
            if (!eventDoc) {
                return NextResponse.json({ error: 'Event not found' }, { status: 404 });
            }
            const detailImages = Array.isArray(eventDoc.images)
                ? eventDoc.images.map((img, idx) => toMediaUrl('events', eventDoc._id, img, `?index=${idx}`, eventDoc.updatedAt))
                : [];
            return NextResponse.json({
                event: { ...eventDoc, images: detailImages, id: eventDoc._id }
            }, {
                status: 200,
                headers: publicCacheHeaders(3600, 86400),
            });
        }

        const rawLimit = parseInt(searchParams.get('limit') || '100', 10);
        const limit = Number.isFinite(rawLimit) ? Math.min(Math.max(rawLimit, 1), 100) : 100;

        // Lightweight list view: evaluate Base64 cover prefix inside MongoDB
        // so zero Base64 image bytes leave Atlas during ISR/origin refreshes.
        const eventsData = await Event.aggregate([
            { $match: { status: { $ne: 'draft' } } },
            { $sort: { date: -1 } },
            { $limit: limit },
            {
                $project: {
                    _id: 1,
                    title: 1,
                    date: 1,
                    endDate: 1,
                    location: 1,
                    category: 1,
                    eventType: 1,
                    academicYear: 1,
                    description: 1,
                    status: 1,
                    isFeatured: 1,
                    short_title: 1,
                    shortTitle: 1,
                    subtitle: 1,
                    tagline: 1,
                    updatedAt: 1,
                    images: firstImageCoverExpr('$images'),
                },
            },
        ]);

        const events = eventsData.map(doc => {
            const id = doc._id?.toString() || doc._id;
            const images = Array.isArray(doc.images)
                ? doc.images.map((img, idx) => toMediaUrl('events', id, img, `?index=${idx}`, doc.updatedAt))
                : [];
            return {
                ...doc,
                images,
                id,
                isFeatured: Boolean(doc.isFeatured),
                short_title: doc.short_title || doc.shortTitle || null,
                subtitle: doc.subtitle || doc.tagline || null,
            };
        });

        return NextResponse.json({ events }, {
            status: 200,
            headers: publicCacheHeaders(1800, 86400),
        });
    } catch (error) {
        console.error('Events GET error:', error);
        return NextResponse.json(
            { error: 'Failed to fetch events' },
            { status: 500 }
        );
    }
}
