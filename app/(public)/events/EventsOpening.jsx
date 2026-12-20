'use client';

import { useLayoutEffect, useRef, useMemo, useState } from 'react';
import Image from 'next/image';
import { ArrowDown, ArrowLeft, ArrowRight, ArrowUpRight, MapPin } from 'lucide-react';
import { getText } from '@/contexts/LanguageContext';
import { LOCAL_EVENT_PHOTOS, showEventFallback } from '@/data/localEventPhotos';
import { clamp, formatTitle, moveToFrame, prepareTitle } from './eventStage';
import styles from './EventsOpening.module.css';

const empty = [];
const labels = {
    en: ['Explore events', 'Previous', 'Next', 'en-IN'],
    te: ['ఈవెంట్స్ చూడండి', 'మునుపటి', 'తదుపరి', 'te-IN'],
    hi: ['कार्यक्रम देखें', 'पिछला', 'अगला', 'hi-IN'],
};
const number = value => String(value).padStart(2, '0');

export default function EventsOpening({ title, all, subtitle, language, events = empty, featured, onSelect, pending = false }) {
    const track = useRef(null);
    const heading = useRef(null);
    const opening = useRef(null);
    const photos = useRef(null);
    const captions = useRef(null);
    const meter = useRef(null);
    const closing = useRef(null);
    const [current, setCurrent] = useState(0);
    const [explore, previous, next, locale] = labels[language] || labels.en;
    const frames = useMemo(() => {
        const ordered = featured ? [featured, ...events.filter(item => item !== featured)] : events;
        const dates = new Intl.DateTimeFormat(locale, { year: 'numeric', month: 'short', day: 'numeric', timeZone: 'UTC' });
        return ordered.filter(item => item.images?.[0]).slice(0, 7).map(event => ({
            event,
            name: pending ? '' : formatTitle(getText(event.title, language)),
            date: event.date && !isNaN(Date.parse(event.date)) ? dates.format(new Date(event.date)) : '',
            location: pending ? '' : getText(event.location, language),
        }));
    }, [events, featured, language, locale, pending]);
    const count = frames.length;
    const go = index => moveToFrame(track.current, index, count);
    const inShowcase = current >= 1 && current <= count;

    useLayoutEffect(() => {
        const section = track.current;
        const view = section.firstElementChild;
        const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
        const type = prepareTitle(heading.current);
        const flagship = document.getElementById('flagship-initiative');
        let pending = 0, range = 0, spacing = 0, last = -1;
        let active = -1;

        function draw() {
            pending = 0;
            if (motion.matches) return;
            const distance = -section.getBoundingClientRect().top;
            const progress = count && range > 0 ? clamp(distance / range) : 0;
            const position = progress * (count + 1);
            if (flagship && (distance >= range || last === count + 1 || last === -1)) {
                const entry = (distance - range) / view.offsetHeight;
                flagship.style.setProperty('--entry', clamp((entry - .22) * 1.5));
            }
            if (position === last) return;
            if (last < .8 || position < .8) {
                type.reveal(position);
                opening.current.style.setProperty('--fade', 1 - clamp(position * 2.4));
            }
            last = position;
            const index = Math.round(position);
            if (active !== index) {
                active = index;
                setCurrent(index);
            }
            closing.current.style.setProperty('--reveal', count ? clamp((position - count - .19) / .77) : 0);
            meter.current.style.transform = `scaleX(${progress})`;
            for (let i = 0; i < count; i++) {
                const slide = photos.current.children[i];
                const caption = captions.current.children[i];
                const d = i + 1 - position;
                const delta = Math.abs(d);
                const focus = clamp(1 - delta);
                const alpha = clamp((1.35 - delta) * 3.4) * clamp((position - .22) * 4) * clamp((count + 1 - position) * 4);
                slide.style.visibility = alpha ? 'visible' : 'hidden';
                slide.style.opacity = alpha * (.56 + .44 * focus);
                // The image below the title is stationary at the centre of
                // each step. Neighbouring photos recede along a diagonal arc.
                if (alpha) {
                    const x = spacing * (d - .062 * Math.sin(Math.PI * d));
                    const y = Math.sin(d * 1.23) * 6;
                    slide.style.transform = `translate3d(${x}px,${y}svh,${-18*d*d}vw) rotateY(${d*41}deg) rotateX(${-3*d}deg)`;
                } else {
                    slide.style.transform = '';
                }
                const selected = index === i + 1;
                caption.style.visibility = selected ? 'visible' : 'hidden';
                caption.style.opacity = selected ? clamp((.5 - delta) * 5) : 0;
                caption.style.transform = `translateY(${selected ? d * 28 : 0}%)`;
            }
        }
        function measure() {
            range = Math.max(0, section.offsetHeight - view.offsetHeight);
            const portrait = view.clientWidth < view.clientHeight;
            spacing = Math.min(view.clientWidth * (portrait ? .98 : .64), photos.current.firstElementChild?.offsetWidth * 1.35 || 0);
            type.measure();
            last = -1;
            draw();
        }
        function scroll() {
            if (!pending) pending = requestAnimationFrame(draw);
        }
        function point(event) {
            if (motion.matches || event.pointerType === 'touch' || last > .8) return;
            type.point(event.type === 'pointerleave' ? null : event.clientX);
        }
        const observer = new ResizeObserver(measure);
        observer.observe(section);
        observer.observe(view);
        observer.observe(heading.current);
        measure();
        window.addEventListener('scroll', scroll, { passive: true });
        view.addEventListener('pointermove', point);
        view.addEventListener('pointerleave', point);
        return () => {
            observer.disconnect();
            window.removeEventListener('scroll', scroll);
            view.removeEventListener('pointermove', point);
            view.removeEventListener('pointerleave', point);
            cancelAnimationFrame(pending);
        };
    }, [count, title]);

    return (
        <section ref={track} className={styles.track} style={{ '--steps': count ? count + 1 : 0 }}
            aria-busy={pending} aria-labelledby="events-title" onKeyDown={event => {
                if (!event.altKey && !event.metaKey && ['ArrowLeft', 'ArrowRight'].includes(event.key)) {
                    event.preventDefault();
                    go(current + (event.key === 'ArrowRight' ? 1 : -1));
                }
            }}>
            <div className={styles.stage} data-ending={count > 0 && current > count}>
                <div className={styles.intro} ref={opening}>
                    <p className={styles.unit}>NSS MJCET</p>
                    <h1 id="events-title" className={styles.word} ref={heading} lang={language} aria-label={title}>
                        {(language === 'en' ? Array.from(title) : [title]).map((part, i) => (
                            <span key={i} aria-hidden="true"><span>{part}</span></span>
                        ))}
                    </h1>
                    <p className={styles.subtitle}>{subtitle}</p>
                </div>
                <div className={styles.closing} ref={closing} aria-hidden="true">
                    <span>Not Me</span>
                    <em>But You</em>
                </div>
                <div className={styles.photos} ref={photos}>
                    {frames.map(({event, name}, index) => (
                        <button key={event.id} className={styles.slide} disabled={pending} type="button" aria-label={name}
                            style={{ '--preview': `url("${LOCAL_EVENT_PHOTOS[index]}")` }}
                            tabIndex={current === index + 1 ? 0 : -1}
                            data-active={current === index + 1}
                            onClick={() => current === index + 1 ? onSelect(event) : go(index + 1)}>
                            <Image src={event.images[0]} alt="" fill unoptimized priority={index === 0} loading={index <= 1 ? 'eager' : 'lazy'}
                                onLoad={e => { e.currentTarget.dataset.ready = 'true'; }}
                                onError={showEventFallback} />
                        </button>
                    ))}
                </div>
                <div ref={captions} className={styles.captions} hidden={pending}>
                    {frames.map(({event, name, date, location}) => (
                        <button type="button" disabled={pending} key={event.id} onClick={() => onSelect(event)} tabIndex={-1}>
                            <strong>{name}<ArrowUpRight aria-hidden="true" /></strong>
                            <span className={styles.meta}>
                                <time dateTime={event.date}>{date}</time>
                                {location && <span><MapPin size={14} aria-hidden="true" />{location}</span>}
                            </span>
                        </button>
                    ))}
                </div>
                <div className={styles.rail}>
                    <div className={styles.meter}><span ref={meter} /></div>
                    {count > 0 && <button type="button" onClick={() => current > count ?
                        document.getElementById('flagship-initiative')?.scrollIntoView({block:'center'}) : go(current+1)}>
                        <ArrowDown size={17} /> {explore}
                    </button>}
                    {inShowcase && (
                        <div className={styles.controls}>
                            <button type="button" aria-label={previous} onClick={() => go(current-1)}><ArrowLeft size={20} /></button>
                            <span>{number(current)} <i>/</i> {number(count)}</span>
                            <button type="button" aria-label={next} onClick={() => go(current+1)}><ArrowRight size={20} /></button>
                        </div>
                    )}
                    <a href="#all-events" onClick={event => {
                        const target = document.getElementById('all-events');
                        if (target) {
                            event.preventDefault();
                            target.scrollIntoView({ block: 'start', behavior: 'instant' });
                            target.focus({ preventScroll: true });
                        }
                    }}>{all} <ArrowUpRight size={17} /></a>
                </div>
            </div>
        </section>
    );
}
