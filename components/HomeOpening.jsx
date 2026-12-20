'use client';

import { useEffect, useRef } from 'react';
import styles from './HomeOpening.module.css';

const WORDS = ['NOT ME', 'BUT YOU'];
const REVEAL_AT = 1270;
const PHOTO_STEP = 150;
const SPREAD_AT = 2420;
const SETTLE_AT = 4420;

// Progress through the reference's slow release, fast separation and long deceleration.
const SPREAD = [
    [0, 0], [180, .012], [330, .035], [480, .08], [600, .14], [700, .23],
    [780, .36], [850, .52], [930, .68], [1030, .79], [1170, .88],
    [1350, .945], [1560, .98], [1800, .997], [2000, 1],
];

function revealWord(word, elapsed) {
    const count = Math.min(word.length, Math.max(0, Math.floor(elapsed / 19) + 1));
    const step = Math.floor(elapsed / 32);
    return Array.from(word.slice(0, count), (letter, index) => {
        if (letter === ' ' || elapsed > 170 + 10 * index) return letter;
        return 'NOTMEBUY'[(step + index * 3) % 8];
    }).join('');
}

export default function HomeOpening({ photos, fieldRef, onFinish, replay }) {
    const wallpaperRef = useRef(null);
    const frameRef = useRef(null);
    const wordRefs = useRef([]);

    useEffect(() => {
        const wallpaper = wallpaperRef.current;
        const frame = frameRef.current;
        const cards = Array.from(fieldRef.current?.children || []);
        const preference = matchMedia('(prefers-reduced-motion: reduce)');
        if (preference.matches || !frame.animate || !cards.length) {
            onFinish();
            return;
        }

        let disposed = false;
        let started = false;
        let raf;
        const animations = [];
        const images = Array.from(frame.children);
        function start() {
            if (started || disposed) return;
            started = true;
            // The first photo cuts run in CSS while React loads. Use the same starting point
            // for the masks and word reveal, including when the browser has already painted.
            const now = performance.now();
            const paint = performance.getEntriesByName('first-contentful-paint')[0];
            const t0 = replay || !paint ? now : Math.max(now - 380, paint.startTime);
            const animate = (el, keyframes, options) => {
                const animation = el.animate(keyframes, { fill: 'both', ...options });
                animation.startTime = t0;
                animations.push(animation);
            };
            // The first, large exposure clears before the type starts to build.
            animate(frame, [{transform: 'scale(1)'}, {transform: 'scale(0)'}],
                {delay: 415, duration: 100, easing: 'cubic-bezier(.76,0,.85,.2)'});
            animate(wallpaper, [{opacity: 1}, {opacity: 0}], {delay: 2360, duration: 410});

            wordRefs.current.forEach((word, i) => {
                const side = word.parentElement;
                const direction = i ? 1 : -1;
                animate(side, [
                    {transform: `translateX(${direction * 4}px)`},
                    {transform: `translateX(calc(${direction} * var(--word-gap)))`},
                ], {delay: 1070, duration: 790, easing: 'cubic-bezier(.59,0,.14,1)'});
                animate(word, [{transform: 'translateY(0)'}, {transform: 'translateY(106%)'}],
                    {delay: 2460 + i * 75, duration: 325, easing: 'cubic-bezier(.71,0,.9,.29)'});
            });

            // Each live link uncovers its own photograph and then travels out of the stack.
            // The phone orbit sits between the header and bottom copy. Start
            // at the centered motto and blend into that space as it opens.
            const field = fieldRef.current.getBoundingClientRect();
            const centerOffset = (innerHeight - field.height) / 2 - field.top;
            cards.forEach((card, i) => {
                const mask = card.firstElementChild;
                const image = mask.querySelector('img');
                const delay = REVEAL_AT + i * PHOTO_STEP;
                animate(mask, [
                    {clipPath: 'inset(50% round 3px)'},
                    {clipPath: 'inset(0% round 3px)'},
                ], {delay, duration: 610, easing: 'cubic-bezier(.76,0,.16,1)'});
                animate(image, [{transform: 'scale(1.52)'}, {transform: 'scale(1)'}],
                    {delay, duration: 610, easing: 'cubic-bezier(.76,0,.16,1)'});
                const positions = SPREAD.map(([ms, p]) => ({
                    offset: ms / (SETTLE_AT - SPREAD_AT),
                    transform: `translate(calc(var(--shift-x) * ${p}), calc(var(--shift-y) * ${p} + ${centerOffset * (1-p)}px)) scale(calc(${1-p} / var(--size) + ${p}))`,
                }));
                animate(card, positions, {delay: SPREAD_AT, duration: SETTLE_AT - SPREAD_AT});
            });

            function tick(now) {
                const elapsed = Math.max(0, now - t0);
                wordRefs.current.forEach((word, i) => {
                    const time = elapsed - 930 - i * 190;
                    if (time < 0) return;
                    const text = time < 255 ? revealWord(WORDS[i], time) : WORDS[i];
                    if (word.textContent !== text) word.textContent = text;
                });
                if (elapsed >= SETTLE_AT) onFinish();
                else raf = requestAnimationFrame(tick);
            }
            raf = requestAnimationFrame(tick);
        }

        const escape = event => { if (event.key === 'Escape') onFinish(); };
        document.addEventListener('keydown', escape);
        window.addEventListener('wheel', onFinish, {passive: true});
        window.addEventListener('touchmove', onFinish, {passive: true});
        preference.addEventListener('change', onFinish);
        const deadline = window.setTimeout(start, 300);
        if (images[0]?.decode) images[0].decode().then(start, start);
        else start();
        return () => {
            disposed = true;
            cancelAnimationFrame(raf);
            clearTimeout(deadline);
            animations.forEach(animation => animation.cancel());
            document.removeEventListener('keydown', escape);
            window.removeEventListener('wheel', onFinish);
            window.removeEventListener('touchmove', onFinish);
            preference.removeEventListener('change', onFinish);
        };
    }, [fieldRef, onFinish, replay]);

    return (
        <div className={styles.opening}>
            <div className={styles.wallpaper} ref={wallpaperRef} />
            <div className={styles.words} aria-label="Not Me But You">
                {WORDS.map((word, i) => (
                    <div className={styles.mask} key={word} aria-hidden="true">
                        <span ref={el => { wordRefs.current[i] = el; }} />
                    </div>
                ))}
            </div>
            <div className={styles.stack} ref={frameRef}>
                {photos.map(src => <img key={src} src={src} alt="" draggable={false} />)}
            </div>
            <button className={styles.skip} onClick={onFinish}>Skip intro</button>
        </div>
    );
}
