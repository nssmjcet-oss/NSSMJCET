'use client';

import { useLayoutEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { motion, useReducedMotion } from 'framer-motion';
import styles from './TeamDirectory.module.css';

const labels = {
    en: ['Governing Body', 'Core & Executive Committee', 'All'],
    hi: ['गवर्निंग बॉडी', 'कोर एवं कार्यकारी समिति', 'सभी'],
    te: ['గవర్నింగ్ బాడీ', 'కోర్ మరియు కార్యనిర్వాహక కమిటీ', 'అన్నీ'],
};

export function groupId(isGB, group) {
    return (isGB ? 'gb-' : 'portfolio-') + group.key.toLowerCase();
}

// One shared selector keeps the role and portfolio controls in sync with
// their section links. All is the continuous, scrollable directory.
export function TeamDirectory({ isGB = false, groups, language, children }) {
    const id = isGB ? 'governing-body' : 'portfolios';
    const copy = labels[language] || labels.en;
    const title = copy[isGB ? 0 : 1];
    const router = useRouter();
    const section = useRef(null);
    const [selected, setSelected] = useState('');
    const active = groups.find(group => group.key === selected);
    const reduce = useReducedMotion();
    const total = groups.reduce((n, group) => n + group.members.length, 0);
    const tabs = [{ key: '', label: copy[2], short: copy[2], count: total }, ...groups];

    useLayoutEffect(() => {
        // A native fragment jump can run after hydration. Give the first
        // chapter the same landing position as the wrapping selector.
        const directory = section.current;
        const header = directory.firstElementChild;
        const measure = () => directory.style.setProperty('--selector-height', header.offsetHeight + 'px');
        const observer = new ResizeObserver(measure);
        observer.observe(header);
        measure();
        return () => observer.disconnect();
    }, []);

    useLayoutEffect(() => {
        function fromHash() {
            const hash = location.hash.slice(1);
            const group = groups.find(item => groupId(isGB, item) === hash);
            if (hash !== id && !group) return;
            setSelected(group?.key || '');
            section.current?.scrollIntoView({ block: 'start', behavior: 'instant' });
        }
        fromHash();
        window.addEventListener('hashchange', fromHash);
        window.addEventListener('popstate', fromHash);
        return () => {
            window.removeEventListener('hashchange', fromHash);
            window.removeEventListener('popstate', fromHash);
        };
    }, [groups, isGB, id]);

    function select(event, tab) {
        if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
        event.preventDefault();
        const group = tab.key ? groupId(isGB, tab) : id;
        router.replace('#' + encodeURIComponent(group), { scroll: false });
        setSelected(tab.key);
        section.current.scrollIntoView({ block: 'start', behavior: 'instant' });
    }

    return (
        <section ref={section} id={id} className={styles.directory} aria-label={title}>
            <header className={styles.selector}>
                <div className={styles.bar}>
                    <h2 className={styles.label}>
                        <span>{isGB ? '01' : '02'}</span>{title}
                    </h2>
                    <nav className={styles.options} aria-label={isGB ? 'Offices' : 'Portfolios'}>
                        {tabs.map(tab => {
                            const current = (active?.key || '') === tab.key;
                            const count = tab.members?.length ?? tab.count;
                            return (
                                <a key={tab.key} href={'#' + encodeURIComponent(tab.key ? groupId(isGB, tab) : id)}
                                    title={tab.label} aria-label={tab.label + ' (' + count + ')'}
                                    aria-current={current ? 'true' : undefined} onClick={e => select(e, tab)}>
                                    {tab.short}<sup>{String(count).padStart(2, '0')}</sup>
                                    {current && <motion.span className={styles.underline} layoutId={id + '-active'}
                                        transition={{ duration: reduce ? 0 : .3, ease: [.22, 1, .36, 1] }} />}
                                </a>
                            );
                        })}
                    </nav>
                </div>
            </header>
            <div key={active?.key || 'all'} className={styles.contents}>
                {children(active)}
            </div>
        </section>
    );
}

export function Backdrop({ title, eyebrow, id }) {
    const ref = useRef(null);
    useLayoutEffect(() => {
        const heading = ref.current;
        const text = heading.firstElementChild;
        function fit() {
            const scale = heading.clientWidth / Math.max(1, text.offsetWidth);
            heading.style.setProperty('--fit', Math.min(1, scale));
        }
        // Keep the title inside this chapter as the last row releases it.
        // Soften it behind portraits and let it disappear before the footer.
        const stage = heading.closest('[data-backdrop]');
        const chapter = stage.parentElement;
        const reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
        let frame = 0;
        const clamp = value => Math.min(1, Math.max(0, value));
        function paint() {
            frame = 0;
            const { top, bottom } = chapter.getBoundingClientRect();
            const h = stage.offsetHeight;
            const dim = clamp((h * .13 - top) / (h * .22));
            const release = clamp((bottom - h * .45) / (h * .48));
            stage.style.opacity = reduce.matches ? 1 : (1 - dim * .81) * release;
        }
        function schedule() {
            if (!frame) frame = requestAnimationFrame(paint);
        }
        const visible = new IntersectionObserver(([entry]) => {
            if (entry.isIntersecting) {
                window.addEventListener('scroll', schedule, { passive: true });
                schedule();
            } else {
                window.removeEventListener('scroll', schedule);
            }
        });
        visible.observe(chapter);
        const observer = new ResizeObserver(() => { fit(); schedule(); });
        observer.observe(heading);
        observer.observe(text);
        fit();
        paint();
        return () => {
            observer.disconnect();
            visible.disconnect();
            window.removeEventListener('scroll', schedule);
            cancelAnimationFrame(frame);
        };
    }, [title]);
    return (
        <div className={styles.backdrop} data-backdrop="">
            <div className={styles.titles}>
                <p className={styles.eyebrow}>{eyebrow}</p>
                <h2 className={styles.headline} ref={ref} id={id}><span>{title}</span></h2>
            </div>
        </div>
    );
}
