'use client';

import { useRef, useState } from 'react';
import DriftingGallery from '@/components/DriftingGallery';
import StartParticleIntro from '@/components/StartParticleIntro';
import { LOCAL_EVENT_PHOTOS } from '@/data/localEventPhotos';
import styles from '@/components/StartParticleIntro.module.css';

const bundledPhotos = LOCAL_EVENT_PHOTOS.map(src => ({ id: src, src }));

export default function GalleryPage() {
    const sceneRef = useRef(null);
    const [entered, setEntered] = useState(false);
    return (
        <div ref={sceneRef} className={styles.scene}>
            <DriftingGallery initialMoments={bundledPhotos} interactive={entered}>
                <StartParticleIntro sceneRef={sceneRef} onCompleteChange={setEntered} />
            </DriftingGallery>
        </div>
    );
}
