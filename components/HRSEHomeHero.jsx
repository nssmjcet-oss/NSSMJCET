'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { ArrowUpRight, RotateCcw } from 'lucide-react';
import HomeOpening from './HomeOpening';
import AsciiMottoCanvas from './AsciiMottoCanvas';
import ScrambleText from './ScrambleText';
import styles from './HRSEHomeHero.module.css';

import { LOCAL_EVENT_PHOTOS } from '@/data/localEventPhotos';

// Center x/y, side length and depth in multiples of the compact opening tile.
const SLOTS = [
    [-.08, .79, .76, -1.17], [1.12, -.55, .93, -1.7],
    [-2.23, -.29, 1.14, .28], [.04, 2.44, 1.04, .99],
    [-.02, -1.71, .92, -.76], [-.84, 1.18, .96, 1.59],
    [-.29, -2.27, 1.39, .79], [2.06, .13, 1.3, .92],
];
const INTRO_PHOTOS = [0, 3, 7, 13].map(i => LOCAL_EVENT_PHOTOS[i % LOCAL_EVENT_PHOTOS.length]);
let introSeen = false;
function extractEventImages(events = []) {
    const out = [];
    const seen = new Set();
    const add = (src) => {
        if (!src || typeof src !== 'string') return;
        const clean = src.trim();
        if (!clean || seen.has(clean)) return;
        seen.add(clean);
        out.push(clean);
    };
    events.forEach((ev) => {
        add(ev?.coverImage);
        add(ev?.image);
        add(ev?.thumbnail);
        if (Array.isArray(ev?.images)) {
            ev.images.forEach((img) => add(typeof img === 'string' ? img : img?.url || img?.src));
        }
    });
    LOCAL_EVENT_PHOTOS.forEach(add);
    return out;
}

export default function HRSEHomeHero({ allEvents = [], heroData, stats = {}, language = 'en',
    fallbackTitle, fallbackDescription, volunteerLabel }) {
    const photoPool = useMemo(() => extractEventImages(allEvents), [allEvents]);
    const stageRef = useRef(null);
    const fieldRef = useRef(null);

    const [playing, setPlaying] = useState(!introSeen);
    const [hoveredIdx, setHoveredIdx] = useState(-1);

    useEffect(() => {
        if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
            introSeen = true;
            setPlaying(false);
        }
    }, []);

    const finishOpening = useCallback(() => {
        introSeen = true;
        setPlaying(false);
    }, []);

    useEffect(() => {
        if (playing) return;
        const field = fieldRef.current;
        const stage = stageRef.current;
        const track = stage.parentElement;
        const cards = Array.from(field.children);
        const reduce = matchMedia('(prefers-reduced-motion: reduce)');
        let visible = false;
        let frame = 0;
        let lastTime = 0;
        let time = 0;
        let turn = 0;
        let targetTurn = 0;
        let tilt = 0;
        let targetTilt = 0;
        let pointerX = 0;
        let unit = 0;
        let range = 0;
        let start = 0;
        let slots = SLOTS;

        function scroll() {
            const distance = Math.min(range, Math.max(0, window.scrollY - start));
            targetTurn = range ? distance / range * Math.PI * 4 : 0;
        }

        function measure() {
            const box = track.getBoundingClientRect();
            start = box.top + window.scrollY;
            const pinnedDistance = Math.round(box.height - stage.offsetHeight);
            range = pinnedDistance > 0 ? pinnedDistance : stage.offsetHeight;
            // Read the layout size, independent of the current perspective transform.
            unit = parseFloat(getComputedStyle(cards[0]).width) / SLOTS[0][2];
            slots = SLOTS.map(([x, y, , z], i) => {
                const style = getComputedStyle(cards[i]);
                return {
                    x: Number(style.getPropertyValue('--mobile-x') || x),
                    // Match the last frame of the opening as the orbit takes over.
                    y: Number(style.getPropertyValue('--mobile-y') || y) * Number(style.getPropertyValue('--orbit-y') || 1),
                    z,
                };
            });
            scroll();
        }

        function render(now) {
            const dt = Math.min(64, now - lastTime) / 1000;
            lastTime = now;
            time += dt;
            const ease = 1 - Math.exp(-dt * 4.2);
            turn += (targetTurn + pointerX - turn) * ease;
            tilt += (targetTilt - tilt) * ease;
            const angle = turn + Math.sin(time * .31) * .32;
            const cos = Math.cos(angle);
            const sin = Math.sin(angle);
            const pitch = tilt + Math.sin(time * .43) * .115;

            // Orbit the centers around a vertical axis. Photos always face the viewer.
            slots.forEach(({ x, y, z }, index) => {
                const horizontal = x * cos + z * sin;
                const depth = z * cos - x * sin;
                const vertical = y * Math.cos(pitch) - depth * Math.sin(pitch);
                const projectedDepth = depth * Math.cos(pitch) + y * Math.sin(pitch);
                const scale = (11 - z) / (11 - projectedDepth);
                const offsetX = horizontal * unit;
                const offsetY = vertical * unit * (.65 + .35 * scale);
                const card = cards[index];
                card.style.transform = `translate3d(${offsetX}px,${offsetY}px,0) scale(${scale})`;
                card.style.zIndex = String(Math.round((projectedDepth + 4) * 100));
            });
            frame = requestAnimationFrame(render);
        }

        function update() {
            cancelAnimationFrame(frame);
            if (reduce.matches) {
                cards.forEach(card => {
                    card.style.removeProperty('transform');
                    card.style.removeProperty('z-index');
                });
            } else if (visible && !document.hidden) {
                lastTime = performance.now();
                frame = requestAnimationFrame(render);
            }
        }

        function move(event) {
            if (event.pointerType !== 'mouse') return;
            pointerX = (event.clientX / innerWidth - .5) * .24;
            targetTilt = (event.clientY / innerHeight - .5) * .25;
        }

        function reset() {
            pointerX = 0;
            targetTilt = 0;
        }

        const observer = new IntersectionObserver(([entry]) => {
            visible = entry.isIntersecting;
            update();
        });
        const resize = new ResizeObserver(measure);
        resize.observe(track);
        resize.observe(stage);
        measure();
        turn = targetTurn;
        observer.observe(field);
        window.addEventListener('scroll', scroll, { passive: true });
        stage.addEventListener('pointermove', move, { passive: true });
        stage.addEventListener('pointerleave', reset);
        document.addEventListener('visibilitychange', update);
        reduce.addEventListener('change', update);
        return () => {
            observer.disconnect();
            resize.disconnect();
            cancelAnimationFrame(frame);
            window.removeEventListener('scroll', scroll);
            stage.removeEventListener('pointermove', move);
            stage.removeEventListener('pointerleave', reset);
            document.removeEventListener('visibilitychange', update);
            reduce.removeEventListener('change', update);
            cards.forEach(card => {
                card.style.removeProperty('transform');
                card.style.removeProperty('z-index');
            });
        };
    }, [playing]);

    const replay = () => {
        stageRef.current.parentElement.scrollIntoView({block: 'start', behavior: 'instant'});
        setPlaying(true);
    };

    const displayTitle =
        heroData?.title?.[language] || heroData?.title?.en || fallbackTitle;
    const displayDesc =
        heroData?.content?.[language] ||
        heroData?.content?.en ||
        fallbackDescription;

    const activities = { en: 'Explore Our Activities', hi: 'हमारी गतिविधियाँ देखें', te: 'మా కార్యక్రమాలు చూడండి' };
    return (
        <section className={styles.heroSection}>
            {playing && <HomeOpening photos={INTRO_PHOTOS} fieldRef={fieldRef} onFinish={finishOpening} replay={introSeen} />}
            <div className={styles.orbitTrack}>
                <div ref={stageRef} className={styles.stage} data-opening={playing}>
                    <div className={styles.topMeta}>
                        <span className={styles.topMetaLabel}>NSS MJCET · Hyderabad</span>
                        <button type="button" onClick={replay} className={styles.replayIntroBtn}>
                            <RotateCcw size={12} strokeWidth={2.2} aria-hidden="true" />
                            <span>Replay Intro</span>
                        </button>
                    </div>
                    <div className={styles.asciiWrap}>
                        <AsciiMottoCanvas className={styles.asciiCanvas} />
                    </div>
                    <div ref={fieldRef} className={styles.floatingField} data-playing={playing}>
                        {SLOTS.map(([x, y, size], idx) => (
                            <Link key={idx} href="/events" className={styles.floatLink}
                                style={{ '--x': x, '--y': y, '--size': size }}
                                tabIndex={playing ? -1 : 0}
                                onMouseEnter={() => setHoveredIdx(idx)} onMouseLeave={() => setHoveredIdx(-1)}
                                onFocus={() => setHoveredIdx(idx)} onBlur={() => setHoveredIdx(-1)}
                                aria-label="See NSS MJCET initiatives">
                                <div className={styles.floatCard}>
                                    <img src={photoPool[(idx * 2) % photoPool.length]}
                                        decoding="async"
                                        onError={event => {
                                            const image = event.currentTarget;
                                            const fallback = LOCAL_EVENT_PHOTOS[(idx * 2) % LOCAL_EVENT_PHOTOS.length];
                                            if (image.getAttribute('src') !== fallback) image.src = fallback;
                                        }}
                                        alt="" draggable={false} className={styles.floatImg} />
                                    <div className={styles.seeInitiativesBar} aria-hidden="true">
                                        <ScrambleText text="SEE INITIATIVES" active={hoveredIdx === idx} speed={20} />
                                        <ArrowUpRight size={12} />
                                    </div>
                                </div>
                            </Link>
                        ))}
                    </div>
                    {/* Bottom Editorial Dock */}
                    <div className={styles.bottomDock}>
                        <div className={styles.dockLeft}>
                            <div className={styles.dockEyebrow}>
                                Muffakham Jah College of Engineering &amp; Technology
                            </div>
                            <p className={styles.dockDesc}>{displayDesc}</p>
                        </div>
                        <div className={styles.dockRight}>
                            <Link href="#events" className={styles.dockBtnPrimary}>
                                <span>{activities[language] || activities.en}</span>
                                <ArrowUpRight size={16} strokeWidth={2.2} aria-hidden="true" />
                            </Link>
                            <Link href="/volunteer" className={styles.dockBtnSecondary}>
                                {volunteerLabel}
                            </Link>
                        </div>
                    </div>
                </div>
            </div>

            {/* Crisp Institutional Summary Bar transitioning into below-the-fold content */}
            <div className={styles.introBand}>
                <div className={`container ${styles.introGrid}`}>
                    <div>
                        <h1 className={styles.introTitle}>{displayTitle}</h1>
                        <p className={styles.introCopy}>
                            {heroData?.subtitle?.[language] || heroData?.subtitle?.en || 'NSS MJCET Chapter · Student Volunteer Corps'} — Official motto: <strong>Not Me But You</strong>.
                        </p>
                    </div>
                    <div className={styles.quickStats}>
                        <div className={styles.quickStatItem}>
                            <strong>{heroData?.volunteers || stats.volunteers || 500}+</strong>
                            <span>Volunteers</span>
                        </div>
                        <div className={styles.quickStatItem}>
                            <strong>{heroData?.events || stats.events || 50}+</strong>
                            <span>Events</span>
                        </div>
                        <div className={styles.quickStatItem}>
                            <strong>{heroData?.serviceHours || stats.serviceHours || 10000}+</strong>
                            <span>Service Hrs</span>
                        </div>
                    </div>
                </div>
            </div>
        </section>
    );
}
