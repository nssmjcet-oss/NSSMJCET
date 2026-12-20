import { toMediaUrl } from '@/lib/media-url';
import { firstImageCoverExpr } from '@/lib/media-projection';
import connectToDatabase from '@/lib/mongodb';
import { Event } from '@/lib/models';
import EventsClient from './EventsClient';

export const metadata = {
    title: 'Events - NSS MJCET',
    description: 'Upcoming and past events organized by NSS MJCET — community service, health camps, environmental drives and more.',
    alternates: {
        canonical: 'https://www.nssmjcet.in/events',
    },
    openGraph: {
        title: 'NSS MJCET Events',
        description: 'Explore upcoming and past events by NSS MJCET — Muffakham Jah College of Engineering and Technology.',
        url: 'https://www.nssmjcet.in/events',
    },
};

// Revalidate events page every hour (purged instantly on-demand by admin changes via /api/revalidate)
export const revalidate = 3600;

async function getEvents() {
    try {
        await connectToDatabase();
        // Replace Base64 cover data inside MongoDB before it crosses the wire.
        const eventsData = await Event.aggregate([
            { $match: { status: 'published' } },
            { $sort: { date: -1 } },
            { $limit: 100 },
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

        return eventsData.map(doc => {
            const id = doc._id?.toString() || doc._id;
            const images = Array.isArray(doc.images)
                ? doc.images.map((img, idx) => toMediaUrl('events', id, img, `?index=${idx}`, doc.updatedAt))
                : [];
            const serialized = {
                ...doc,
                images,
                id,
                _id: id,
                isFeatured: Boolean(doc.isFeatured),
                short_title: doc.short_title || doc.shortTitle || null,
                subtitle: doc.subtitle || doc.tagline || null,
                category: doc.category || null,
                createdBy: doc.createdBy || null,
                date: doc.date instanceof Date ? doc.date.toISOString() : (doc.date || null),
                endDate: doc.endDate instanceof Date ? doc.endDate.toISOString() : (doc.endDate || null),
            };
            return JSON.parse(JSON.stringify(serialized));
        });
    } catch (error) {
        console.error('Error fetching events:', error);
        return [];
    }
}

export default async function EventsPage() {
    const events = await getEvents();
    
    const eventSchema = {
        "@context": "https://schema.org",
        "@type": "ItemList",
        "itemListElement": events.map((ev, idx) => ({
            "@type": "ListItem",
            "position": idx + 1,
            "item": {
                "@type": "Event",
                "name": typeof ev.title === 'object' ? (ev.title.en || Object.values(ev.title)[0]) : (ev.title || 'NSS Event'),
                "startDate": ev.date,
                "endDate": ev.endDate || ev.date,
                "eventAttendanceMode": "https://schema.org/OfflineEventAttendanceMode",
                "eventStatus": "https://schema.org/EventScheduled",
                "location": {
                    "@type": "Place",
                    "name": ev.location || "Muffakham Jah College of Engineering & Technology",
                    "address": {
                        "@type": "PostalAddress",
                        "streetAddress": "Road No. 3, Banjara Hills",
                        "addressLocality": "Hyderabad",
                        "postalCode": "500034",
                        "addressCountry": "IN"
                    }
                },
                "organizer": {
                    "@type": "Organization",
                    "name": "NSS MJCET",
                    "url": "https://www.nssmjcet.in"
                }
            }
        }))
    };

    return (
        <>
            <script
                type="application/ld+json"
                dangerouslySetInnerHTML={{ __html: JSON.stringify(eventSchema) }}
            />
            <EventsClient events={events} />
        </>
    );
}

