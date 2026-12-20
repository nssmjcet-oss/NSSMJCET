'use client';

import { memo } from 'react';
import { usePathname } from 'next/navigation';

/**
 * Editorial Paper Grain — replaces legacy neon blobs.
 * Subtle monochrome texture on light pages; hidden on /gallery (pure obsidian).
 */
const MeshGradient = memo(function MeshGradient() {
    const pathname = usePathname();
    if (pathname === '/gallery') return null;

    return (
        <div
            aria-hidden="true"
            style={{
                position: 'fixed',
                inset: 0,
                pointerEvents: 'none',
                zIndex: 0,
                opacity: 0.35,
                backgroundImage: 'var(--marvel-noise)',
                backgroundRepeat: 'repeat',
            }}
        />
    );
});

export default MeshGradient;
