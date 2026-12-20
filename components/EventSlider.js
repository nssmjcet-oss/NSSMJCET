'use client';

import { useState, useEffect, useRef, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ChevronLeft, ChevronRight, MapPin, Pause, Play } from 'lucide-react';
import { useLanguage, getText } from '@/contexts/LanguageContext';
import { fetchWithCache } from '@/utils/client-cache';
import styles from './EventSlider.module.css';

const AUTOPLAY_MS = 1450;
const TRANSITION_EASE = [0.22, 1, 0.36, 1];

/**
 * Shortest circular offset from active index so looping is seamless.
 * Returns values in [-Math.floor(len/2), +Math.floor(len/2)].
 */
function getCircularOffset(index, activeIndex, total) {
    if (total <= 1) return 0;
    let diff = index - activeIndex;
    const half = total / 2;
    if (diff > half) diff -= total;
    if (diff < -half) diff += total;
    return diff;
}

function formatEventDate(event, language) {
    if (!event?.date) return '';
    const locale = language === 'en' ? 'en-US' : language === 'te' ? 'te-IN' : 'hi-IN';
    const start = new Date(event.date);
    if (Number.isNaN(start.getTime())) return '';

    const startDay = start.getDate();
    const startMonth = start.toLocaleString(locale, { month: 'long' });

    if (event.endDate && event.endDate !== event.date) {
        const end = new Date(event.endDate);
        if (!Number.isNaN(end.getTime())) {
            if (end.getMonth() === start.getMonth() && end.getFullYear() === start.getFullYear()) {
                return `${startDay}–${end.getDate()} ${startMonth}`;
            }
            const endMonth = end.toLocaleString(locale, { month: 'short' });
            return `${startDay} ${start.toLocaleString(locale, { month: 'short' })} – ${end.getDate()} ${endMonth}`;
        }
    }
    return `${startDay} ${startMonth}`;
}

export default function EventSlider({ onViewDetails, detailsOpen }) {
    const { language } = useLanguage();
    const sectionRef = useRef(null);
    const touchStartRef = useRef({ x: null, y: null });

    const [events, setEvents] = useState([]);
    const [loading, setLoading] = useState(true);
    const [position, setPosition] = useState(0);
    const [hasFocus, setHasFocus] = useState(false);
    const [touching, setTouching] = useState(false);
    const [direction, setDirection] = useState(1);
    const [isHovered, setIsHovered] = useState(false);
    const [userPaused, setUserPaused] = useState(false);
    const [isInView, setIsInView] = useState(true);
    const [isTabVisible, setIsTabVisible] = useState(true);
    const [reducedMotion, setReducedMotion] = useState(false);
    const [viewportWidth, setViewportWidth] = useState(1280);
    const [restartTick, setRestartTick] = useState(0);

    // Fetch live NSS MJCET events from existing endpoint
    useEffect(() => {
        fetchWithCache('/api/events')
            .then((data) => {
                if (data?.events && Array.isArray(data.events)) {
                    setEvents(data.events);
                }
                setLoading(false);
            })
            .catch((err) => {
                console.error('Failed to fetch events:', err);
                setLoading(false);
            });
    }, []);

    // Track viewport width for exact responsive fan geometry
    useEffect(() => {
        const update = () => setViewportWidth(window.innerWidth);
        update();
        window.addEventListener('resize', update, { passive: true });
        return () => window.removeEventListener('resize', update);
    }, []);

    // Respect reduced motion preference
    useEffect(() => {
        if (typeof window === 'undefined' || !window.matchMedia) return;
        const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
        setReducedMotion(mq.matches);
        const handler = (e) => setReducedMotion(e.matches);
        mq.addEventListener?.('change', handler);
        return () => mq.removeEventListener?.('change', handler);
    }, []);

    // Pause autoplay when browser tab is hidden
    useEffect(() => {
        const onVis = () => setIsTabVisible(!document.hidden);
        onVis();
        document.addEventListener('visibilitychange', onVis);
        return () => document.removeEventListener('visibilitychange', onVis);
    }, []);

    // Pause autoplay when section is offscreen
    useEffect(() => {
        const el = sectionRef.current;
        if (!el || typeof IntersectionObserver === 'undefined') return;
        const obs = new IntersectionObserver(
            ([entry]) => setIsInView(entry.isIntersecting),
            { threshold: 0.15 }
        );
        obs.observe(el);
        return () => obs.disconnect();
    }, [loading, events.length]);

    const total = events.length;
    const activeIndex = total ? ((position % total) + total) % total : 0;

    const goNext = useCallback(() => {
        if (total <= 1) return;
        setDirection(1);
        setPosition(prev => prev + 1);
        setRestartTick((t) => t + 1);
    }, [total]);

    const goPrev = useCallback(() => {
        if (total <= 1) return;
        setDirection(-1);
        setPosition(prev => prev - 1);
        setRestartTick((t) => t + 1);
    }, [total]);

    const goTo = useCallback(
        (targetIndex) => {
            if (total <= 1 || targetIndex === activeIndex) return;
            const offset = getCircularOffset(targetIndex, activeIndex, total);
            setDirection(offset >= 0 ? 1 : -1);
            setPosition(prev => prev + offset);
            setRestartTick((t) => t + 1);
        },
        [activeIndex, total]
    );

    // Preload active and immediate neighboring event photos
    useEffect(() => {
        if (total === 0) return;
        const preloadIndices = [
            activeIndex,
            (activeIndex + 1) % total,
            (activeIndex - 1 + total) % total,
        ];
        preloadIndices.forEach((i) => {
            const src = events[i]?.images?.[0];
            if (src && typeof window !== 'undefined') {
                const img = new window.Image();
                img.src = src;
            }
        });
    }, [activeIndex, events, total]);

    // Fast automatic autoplay loop
    useEffect(() => {
        if (total <= 1 || detailsOpen || hasFocus || touching || isHovered || userPaused || !isInView || !isTabVisible || reducedMotion) {
            return;
        }
        const timer = setInterval(() => {
            setDirection(1);
            setPosition(prev => prev + 1);
        }, AUTOPLAY_MS);
        return () => clearInterval(timer);
    }, [total, detailsOpen, hasFocus, touching, isHovered, userPaused, isInView, isTabVisible, reducedMotion, restartTick]);

    const handleKeyDown = (e) => {
        if (e.key === 'ArrowRight') {
            e.preventDefault();
            goNext();
        } else if (e.key === 'ArrowLeft') {
            e.preventDefault();
            goPrev();
        }
    };

    const handleTouchStart = (e) => {
        if (!e.touches?.[0]) return;
        touchStartRef.current = { x: e.touches[0].clientX, y: e.touches[0].clientY };
    };

    const handleTouchEnd = (e) => {
        const start = touchStartRef.current;
        if (start.x === null || !e.changedTouches?.[0]) return;
        const dx = e.changedTouches[0].clientX - start.x;
        const dy = e.changedTouches[0].clientY - start.y;
        touchStartRef.current = { x: null, y: null };
        // Trigger swipe ONLY when clearly horizontal so vertical page scroll is untouched
        if (Math.abs(dx) > 42 && Math.abs(dx) > Math.abs(dy) * 1.25) {
            if (dx < 0) goNext();
            else goPrev();
        }
    };

    const headingLabel =
        language === 'en' ? 'EVENTS' : language === 'te' ? 'మా కార్యక్రమాలు' : 'हमारे कार्यक्रम';
    const exploreLabel =
        language === 'en' ? 'Explore Event' : language === 'te' ? 'వివరాలు చూడండి' : 'विवरण देखें';
    const ofLabel = language === 'en' ? 'OF' : language === 'te' ? '/' : '/';

    if (loading) {
        return (
            <section id="events" className={styles.eventSection}>
                <div className={styles.inner}>
                    <h2 className={styles.sectionTitle}>{headingLabel}</h2>
                    <div className={styles.loadingState}>Loading...</div>
                </div>
            </section>
        );
    }

    if (total === 0) {
        return (
            <section id="events" className={styles.eventSection}>
                <div className={styles.inner}>
                    <h2 className={styles.sectionTitle}>{headingLabel}</h2>
                    <div className={styles.emptyState}>
                        <p>
                            {language === 'en'
                                ? 'Stay tuned for upcoming events!'
                                : language === 'te'
                                    ? 'రాబోయే కార్యక్రమాల కోసం వేచి ఉండండి!'
                                    : 'आगामी कार्यक्रमों के लिए बने रहें!'}
                        </p>
                    </div>
                </div>
            </section>
        );
    }

    const activeEvent = events[activeIndex] || events[0];
    const activeTitle = getText(activeEvent.title, language);
    const activeDate = formatEventDate(activeEvent, language);
    const activeLocation = getText(activeEvent.location, language) || '';

    // Responsive fan geometry (matches Kobra Screenshot 1 proportions cleanly)
    const isMobile = viewportWidth < 600;
    const isTablet = viewportWidth >= 600 && viewportWidth < 960;
    const left = Math.min(isMobile ? 1 : 2, Math.floor((total - 1) / 2));
    const right = Math.min(isMobile ? 1 : 2, total - left - 1);
    const offsets = total === 1 ? [0] : Array.from({length: left + right + 3}, (_, i) => i - left - 1);

    const getCardPose = (offset) => {
        const abs = Math.abs(offset);
        const sign = offset === 0 ? 0 : offset > 0 ? 1 : -1;

        if (abs === 0) {
            return { x: 0, y: 0, scale: 1, rotate: 0, opacity: 1, veil: 0, zIndex: 5 };
        }
        if (abs === 1) {
            const xDist = isMobile ? viewportWidth * 0.24 : isTablet ? 162 : Math.min(215, viewportWidth * 0.165);
            const yDrop = isMobile ? 22 : 28;
            return {
                x: sign * xDist,
                y: yDrop,
                scale: isMobile ? 0.8 : 0.85,
                rotate: sign * (isMobile ? 14 : 16),
                opacity: 1,
                veil: isMobile ? 0.34 : 0.28,
                zIndex: 3,
            };
        }
        if (abs === 2) {
            const xDist = isTablet ? 275 : Math.min(370, viewportWidth * 0.29);
            const yDrop = isTablet ? 64 : 74;
            return {
                x: sign * xDist,
                y: yDrop,
                scale: 0.67,
                rotate: sign * 30,
                opacity: isMobile ? 0 : 0.94,
                veil: 0.6,
                zIndex: 1,
            };
        }
        // Hidden off-fan resting state (pre-positioned on its side for smooth entry)
        const hiddenX = isMobile ? 280 : isTablet ? 440 : 540;
        return {
            x: sign * hiddenX,
            y: 96,
            scale: 0.5,
            rotate: sign * 42,
            opacity: 0,
            veil: 0.85,
            zIndex: 0,
        };
    };

    const formattedIndex = String(activeIndex + 1).padStart(2, '0');
    const formattedTotal = String(total).padStart(2, '0');

    return (
        <section
            ref={sectionRef}
            id="events"
            className={styles.eventSection}
            aria-label="NSS MJCET Events Carousel"
            onFocusCapture={() => setHasFocus(true)}
            onBlurCapture={e => setHasFocus(e.currentTarget.contains(e.relatedTarget))}
            onPointerEnter={e => setIsHovered(e.pointerType === 'mouse')}
            onPointerLeave={() => setIsHovered(false)}
        >
            <div className={styles.dottedGround} aria-hidden="true" />

            <div className={styles.inner}>
                {/* Dynamic Event Counter: 03 OF 12 */}
                <div className={styles.counterRow} aria-live={hasFocus || userPaused ? 'polite' : 'off'}>
                    <span className={styles.counterNumWrap}>
                        <AnimatePresence mode="popLayout" initial={false}>
                            <motion.span
                                key={formattedIndex}
                                className={styles.counterNum}
                                initial={{ y: direction >= 0 ? 12 : -12, opacity: 0 }}
                                animate={{ y: 0, opacity: 1 }}
                                exit={{ y: direction >= 0 ? -12 : 12, opacity: 0 }}
                                transition={{ duration: 0.18, ease: TRANSITION_EASE }}
                            >
                                {formattedIndex}
                            </motion.span>
                        </AnimatePresence>
                    </span>
                    <span>
                        {ofLabel} {formattedTotal}
                    </span>
                </div>

                {/* Large Minimal Centered Heading */}
                <h2 className={styles.sectionTitle}>{headingLabel}</h2>

                {/* Central 3D Fan Photographic Carousel */}
                <div
                    className={styles.fanViewport}
                    tabIndex={0}
                    onKeyDown={handleKeyDown}
                    onTouchStart={e => { setTouching(true); handleTouchStart(e); }}
                    onTouchEnd={e => { setTouching(false); handleTouchEnd(e); }}
                    onTouchCancel={() => setTouching(false)}
                    role="region"
                    aria-roledescription="carousel"
                    aria-label="Events showcase"
                >
                    <div className={styles.fanStage}>
                        {offsets.map(offset => {
                            const serial = position + offset;
                            const idx = ((serial % total) + total) % total;
                            const event = events[idx];
                            const abs = Math.abs(offset);
                            const visible = offset >= -left && offset <= right;
                            const pose = visible ? getCardPose(offset) : getCardPose(Math.sign(offset) * 3);
                            const isActive = offset === 0;
                            const coverImage = event.images?.[0] || '/uploads/nss-logo.png';
                            const title = getText(event.title, language);

                            return (
                                <motion.button
                                    key={serial}
                                    tabIndex={visible ? 0 : -1}
                                    aria-hidden={!visible}
                                    type="button"
                                    className={`${styles.fanCard} ${isActive ? styles.fanCardActive : ''}`}
                                    aria-label={isActive ? `Explore ${title}` : `Show ${title}`}
                                    aria-current={isActive ? 'true' : undefined}
                                    initial={false}
                                    animate={{
                                        x: pose.x,
                                        y: pose.y,
                                        scale: pose.scale,
                                        rotate: pose.rotate,
                                        opacity: pose.opacity,
                                    }}
                                    transition={
                                        reducedMotion
                                            ? { duration: 0 }
                                            : { duration: 0.38, ease: TRANSITION_EASE }
                                    }
                                    style={{
                                        zIndex: pose.zIndex,
                                        pointerEvents: visible ? 'auto' : 'none',
                                    }}
                                    onClick={() => {
                                        if (isActive) {
                                            if (onViewDetails) onViewDetails(event);
                                        } else {
                                            goTo(idx);
                                        }
                                    }}
                                >
                                    <img
                                        src={coverImage}
                                        alt={title}
                                        className={styles.fanCardImg}
                                        loading={abs <= 1 ? 'eager' : 'lazy'}
                                        onError={(e) => {
                                            if (!e.currentTarget.src.endsWith('/uploads/nss-logo.png')) e.currentTarget.src = '/uploads/nss-logo.png';
                                        }}
                                    />
                                    <span
                                        className={styles.cardVeil}
                                        style={{ opacity: pose.veil }}
                                        aria-hidden="true"
                                    />
                                </motion.button>
                            );
                        })}
                    </div>
                </div>

                {/* Info Row Flanked by Circular < and > Arrows */}
                <div className={styles.infoRow}>
                    <button
                        type="button"
                        className={styles.arrowBtn}
                        onClick={goPrev}
                        aria-label="Previous event"
                        disabled={total <= 1}
                    >
                        <ChevronLeft size={18} strokeWidth={1.8} />
                    </button>

                    <div className={styles.infoCenter}>
                        <AnimatePresence mode="wait" initial={false}>
                            <motion.div
                                key={activeEvent._id || activeEvent.id || activeIndex}
                                initial={{ y: 10, opacity: 0 }}
                                animate={{ y: 0, opacity: 1 }}
                                exit={{ y: -10, opacity: 0 }}
                                transition={{ duration: 0.18, ease: TRANSITION_EASE }}
                            >
                                <h3 className={styles.eventTitle}>{activeTitle}</h3>
                                {(activeLocation || activeDate) && (
                                    <div className={styles.eventMeta}>
                                        {activeLocation && (
                                            <>
                                                <MapPin size={13} strokeWidth={1.8} aria-hidden="true" />
                                                <span>{activeLocation}</span>
                                            </>
                                        )}
                                        {activeLocation && activeDate && (
                                            <span className={styles.metaSep} aria-hidden="true">·</span>
                                        )}
                                        {activeDate && <span>{activeDate}</span>}
                                    </div>
                                )}
                            </motion.div>
                        </AnimatePresence>
                    </div>

                    <button
                        type="button"
                        className={styles.arrowBtn}
                        onClick={goNext}
                        aria-label="Next event"
                        disabled={total <= 1}
                    >
                        <ChevronRight size={18} strokeWidth={1.8} />
                    </button>
                </div>

                {/* Explore Event Pill + Accessible Pause/Play */}
                <div className={styles.actionRow}>
                    <button
                        type="button"
                        className={styles.exploreBtn}
                        onClick={() => onViewDetails && onViewDetails(activeEvent)}
                    >
                        {exploreLabel}
                    </button>
                    {total > 1 && !reducedMotion && (
                        <button
                            type="button"
                            className={styles.playToggle}
                            onClick={() => setUserPaused((p) => !p)}
                            aria-label={userPaused ? 'Play slideshow' : 'Pause slideshow'}
                            title={userPaused ? 'Play' : 'Pause'}
                        >
                            {userPaused ? <Play size={14} /> : <Pause size={14} />}
                        </button>
                    )}
                </div>
            </div>
        </section>
    );
}
