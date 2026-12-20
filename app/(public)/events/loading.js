'use client';

import { useEffect, useState } from 'react';
import { useLanguage } from '@/contexts/LanguageContext';
import { fetchWithCache } from '@/utils/client-cache';
import { LOCAL_EVENT_PHOTOS } from '@/data/localEventPhotos';
import EventsClient, { eventTranslations } from './EventsClient';
import EventsOpening from './EventsOpening';

// Keep the real scroll distance from the first paint, even on a cold visit.
// The uncaptioned local photographs are only a preview while data is in flight.
const preview = LOCAL_EVENT_PHOTOS.slice(0, 7).map(image => ({ id: image, images: [image] }));

export default function Loading() {
    const { language } = useLanguage();
    const [events, setEvents] = useState(null);
    useEffect(() => {
        let active = true;
        // Shares both the Home request and its cache. The route's own server
        // result replaces this boundary even if the list request fails.
        fetchWithCache('/api/events').then(data => {
            const published = data?.events?.filter(item => item.status === 'published');
            if (active && published?.length) setEvents(published);
        }).catch(() => {});
        return () => { active = false; };
    }, []);
    if (events) return <EventsClient events={events} />;
    const copy = eventTranslations[language] || eventTranslations.en;
    return <EventsOpening title={copy.title} all={copy.all} subtitle={copy.subtitle}
        language={language} events={preview} pending />;
}
