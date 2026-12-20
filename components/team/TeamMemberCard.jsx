'use client';

import { useRef, useState } from 'react';
import Image from 'next/image';
import LinkedInBadge from './LinkedInBadge';
import {
    getMemberName, getMemberPosition, getMembershipLabel,
    getMemberInitials, getValidLinkedIn, getMemberQuote, isPortfolioLead,
} from './TeamUtils';
import styles from './TeamMemberCard.module.css';

function tilt(event) {
    if (event.pointerType !== 'mouse' || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const card = event.currentTarget;
    const bounds = card.getBoundingClientRect();
    const x = (event.clientX - bounds.left) / bounds.width - .5;
    const y = (event.clientY - bounds.top) / bounds.height - .5;
    card.style.setProperty('--rx', -y * 6 + 'deg');
    card.style.setProperty('--ry', x * 7 + 'deg');
    card.style.setProperty('--shine', (x + .5) * 100 + '%');
}

function resetTilt(event) {
    for (const prop of ['--rx', '--ry', '--shine']) event.currentTarget.style.removeProperty(prop);
}

export default function TeamMemberCard({ member, language = 'en', variant = 'light', priority = false }) {
    const [expanded, setExpanded] = useState(false);
    const dismissed = useRef(false);
    const [imgFailed, setImgFailed] = useState(false);
    const name = getMemberName(member, language).trim();
    const position = getMemberPosition(member, language);
    const category = getMembershipLabel(member.role);
    const quote = getMemberQuote(member, language);
    const linkedin = getValidLinkedIn(member);
    const lead = isPortfolioLead(member);
    const office = variant === 'gb';
    const interactive = !office || Boolean(quote);
    const [read, info, close] = {
        en: ['Read quote', 'Show membership', 'Close'],
        hi: ['विचार पढ़ें', 'सदस्यता दिखाएँ', 'बंद करें'],
        te: ['సందేశం చదవండి', 'సభ్యత్వం చూపండి', 'మూసివేయండి'],
    }[language] || ['Read quote', 'Show membership', 'Close'];
    const action = office ? read : info;

    function onMove(event) {
        tilt(event);
        if (interactive && event.pointerType === 'mouse' && !dismissed.current) setExpanded(true);
    }

    function onLeave(event) {
        resetTilt(event);
        dismissed.current = false;
        if (event.pointerType === 'mouse') setExpanded(false);
    }

    function toggle() {
        dismissed.current = expanded;
        setExpanded(!expanded);
    }

    return (
        <article className={`${styles.card} ${office ? styles.office : styles.committee}`}
            data-open={expanded} data-role={member.role} data-lead={lead}
            aria-label={`${name}, ${position}`} onPointerMove={onMove} onPointerLeave={onLeave}>
            <div className={styles.print}>
                <div className={styles.frame}>
                    {member.image && !imgFailed ? (
                        <Image src={member.image} alt={name} fill
                            sizes={office ? '(max-width: 500px) 72vw, 358px' : '(max-width: 520px) 45vw, 236px'}
                            className={styles.photo} priority={priority}
                            loading={priority ? undefined : 'lazy'}
                            decoding="async"
                            unoptimized
                            onError={() => setImgFailed(true)} />
                    ) : (
                        <span className={styles.placeholder}>{getMemberInitials(name)}</span>
                    )}
                    <div className={styles.shade} />
                    {interactive && (
                        <div className={styles.reveal} aria-hidden={!expanded}>
                            {office ? <blockquote>“{quote}”</blockquote> : <span>{category}</span>}
                        </div>
                    )}
                    <LinkedInBadge url={linkedin} name={name} className={styles.linkedin} />
                </div>
                <div className={styles.meta}>
                    <h3>{name}</h3>
                    <p>{position || category}</p>
                </div>
                {interactive && <button type="button" aria-expanded={expanded}
                    aria-label={`${expanded ? close : action} · ${name}`}
                    onClick={toggle}
                    onKeyDown={event => { if (event.key === 'Escape' && expanded) toggle(); }}
                    className={styles.panelToggle} />}
            </div>
        </article>
    );
}
