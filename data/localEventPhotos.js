export const EVENT_FALLBACK = '/uploads/nss-bg.png';

export function showEventFallback(event) {
    const image = event.currentTarget;
    if (image.getAttribute('src') === EVENT_FALLBACK) return;
    image.removeAttribute('srcset');
    image.src = EVENT_FALLBACK;
}

// Photographs shipped with this checkout, also available before the public API resolves.
export const LOCAL_EVENT_PHOTOS = [
    '/uploads/events/1772212213205-20251110130725.jpg',
    '/uploads/events/1772212213217-20251110152340.jpg',
    '/uploads/events/1772212213224-20251110145020.jpg',
    '/uploads/events/1772212567791-NSS01-3.jpg',
    '/uploads/events/1772212567799-NSS01-1.jpg',
    '/uploads/events/1772219830691-Untitleddesign2.jpg',
    '/uploads/events/1772219830824-Untitleddesign3.jpg',
    '/uploads/events/1772219830828-Untitleddesign4.jpg',
    '/uploads/events/1772219830840-Untitleddesign.jpg',
    '/uploads/events/1772219830843-Untitleddesign1.jpg',
    '/uploads/events/1772258195952-2.jpg',
    '/uploads/events/1772258195981-3.jpg',
    '/uploads/events/1772258195986-4.jpg',
    '/uploads/events/1772258196004-5.jpg',
    '/uploads/events/1772258936928-Untitleddesign1.jpg',
    '/uploads/events/1772258937261-Untitleddesign2.jpg',
    '/uploads/events/1772258937294-Untitleddesign.jpg',
    '/uploads/events/1772258937302-DSC90851.jpg',
];

