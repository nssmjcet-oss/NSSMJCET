'use client';

import { useEffect } from 'react';

/**
 * Global SplashScreen disabled in favor of the seamless HRSE-inspired
 * splash-to-hero choreography integrated directly on the Homepage (/).
 * Internal routes never replay a splash overlay.
 */
export default function SplashScreen({ onComplete }) {
    useEffect(() => {
        if (onComplete) onComplete();
    }, [onComplete]);

    return null;
}
