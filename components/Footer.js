'use client';

import { Fragment, useEffect, useRef, useState } from 'react';
import Image from 'next/image';
import { Github, Linkedin, MapPin, Mail, Phone } from 'lucide-react';
import { useLanguage } from '@/contexts/LanguageContext';
import { fetchWithCache } from '@/utils/client-cache';
import styles from './Footer.module.css';

const translations = {
    en: {
        about: 'About NSS',
        quickLinks: 'Quick Links',
        contact: 'Contact Us',
        followUs: 'Follow Us',
        home: 'Home',
        announcements: 'Announcements',
        events: 'Events',
        volunteer: 'Become a Volunteer',
        address: 'Muffakham Jah College of Engineering & Technology',
        addressLine2: 'Road No. 3, Banjara Hills, Hyderabad - 500034',
        email: 'nssmjcet@mjcollege.ac.in',
        phone: '+91 99637 43377',
        copyright: '© 2026 NSS MJCET. All rights reserved.',
        motto: 'Not Me But You',
        creditsHeading: 'Website Credits',
        leadTag: 'Lead Dev',
        conceptTag: 'Concept',
        leadBadge: 'Lead Designer & Developer',
        leadNote: 'Designed & built the entire website.',
        contributorBadge: 'Early Concept & Ideation',
        contributorNote: 'Early concepts & ideation.',
    },
    te: {
        about: 'NSS గురించి',
        quickLinks: 'శీఘ్ర లింకులు',
        contact: 'మమ్మల్ని సంప్రదించండి',
        followUs: 'మమ్మల్ని అనుసరించండి',
        home: 'హోమ్',
        announcements: 'నోటీసులు',
        events: 'ఈవెంట్స్',
        volunteer: 'వాలంటీర్ అవ్వండి',
        address: 'మొఫఖం జా కాలేజ్ ఆఫ్ ఇంజినీరింగ్ & టెక్నాలజీ',
        addressLine2: 'రోడ్ నం. 3, బంజారా హిల్స్, హైదరాబాద్ - 500034',
        email: 'nssmjcet@mjcollege.ac.in',
        phone: '+91 99637 43377',
        copyright: '© 2026 NSS MJCET. అన్ని హక్కులు రక్షించబడ్డాయి.',
        motto: 'నేను కాదు మీరు',
        creditsHeading: 'వెబ్‌సైట్ క్రెడిట్స్',
        leadTag: 'లీడ్ డెవ్',
        conceptTag: 'భావన',
        leadBadge: 'లీడ్ డిజైనర్ & డెవలపర్',
        leadNote: 'మొత్తం వెబ్‌సైట్‌ను రూపొందించి అభివృద్ధి చేశారు.',
        contributorBadge: 'ప్రారంభ భావన & ఆలోచన',
        contributorNote: 'ప్రారంభ ఆలోచనలు మరియు భావన.',
    },
    hi: {
        about: 'एनएसएस के बारे में',
        quickLinks: 'त्वरित लिंक',
        contact: 'हमसे संपर्क करें',
        followUs: 'हमें फॉलो करें',
        home: 'होम',
        announcements: 'घोषणाएँ',
        events: 'कार्यक्रम',
        volunteer: 'स्वयंसेवक बनें',
        address: 'मुफ़क्खम जा कॉलेज ऑफ़ इंजीनियरिंग एंड टेक्नोलॉजी',
        addressLine2: 'रोड नंबर 3, बंजारा हిల్स, हैदराबाद - 500034',
        email: 'nssmjcet@mjcollege.ac.in',
        phone: '+91 99637 43377',
        copyright: '© 2026 एनएसएस एमजेसीईटी। सर्वाधिकार सुरक्षित।',
        motto: 'मैं नहीं बल्कि आप',
        creditsHeading: 'वेबसाइट क्रेडिट्स',
        leadTag: 'लीड डेव',
        conceptTag: 'अवधारणा',
        leadBadge: 'लीड डिज़ाइनर एवं डेवलपर',
        leadNote: 'पूरी वेबसाइट को डिज़ाइन और विकसित किया।',
        contributorBadge: 'प्रारंभिक अवधारणा एवं आइडिएशन',
        contributorNote: 'प्रारंभिक विचार और अवधारणा।',
    },
};

function isLeadDeveloper(dev) {
    return /adnan/i.test(dev?.name || '');
}

function getInitials(name = '') {
    return name
        .split(/\s+/)
        .filter(Boolean)
        .map((part) => part[0])
        .join('')
        .toUpperCase()
        .slice(0, 2) || '?';
}

function safeExternalUrl(raw) {
    if (!raw || typeof raw !== 'string') return null;
    const trimmed = raw.trim();
    if (!trimmed) return null;
    try {
        const parsed = new URL(/^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`);
        return parsed.protocol === 'https:' || parsed.protocol === 'http:' ? parsed.href : null;
    } catch {
        return null;
    }
}

function CreditAvatar({ dev, lead, caretLeft, isOpen, onOpen, onClose, onToggle, failed, onImgError, t }) {
    const githubUrl = safeExternalUrl(dev.github_url || dev.github);
    const linkedinUrl = safeExternalUrl(dev.linkedin_url || dev.linkedin);
    const showPhoto = Boolean(dev.image) && !failed;

    return (
        <div
            role="listitem"
            className={`${styles.creditItem} ${isOpen ? styles.creditItemOpen : ''}`}
            onMouseEnter={onOpen}
            onMouseLeave={onClose}
            onFocus={onOpen}
            onBlur={(e) => {
                if (!e.currentTarget.contains(e.relatedTarget)) onClose();
            }}
        >
            {/* Compact Light Editorial Upward Card */}
            <div
                className={styles.creditPopover}
                style={{ '--caret-left': caretLeft }}
                role="tooltip"
                aria-hidden={!isOpen}
            >
                <div className={styles.creditPopoverCard}>
                    <div className={styles.creditPopoverTop}>
                        <div className={styles.creditPopoverIdentity}>
                            <span className={styles.creditPopoverName}>{dev.name || 'NSS Developer'}</span>
                            <span className={lead ? styles.creditPopoverRoleLead : styles.creditPopoverRole}>
                                {lead ? t.leadBadge : t.contributorBadge}
                            </span>
                        </div>
                        {(githubUrl || linkedinUrl) && (
                            <div className={styles.creditPopoverLinks}>
                                {githubUrl && (
                                    <a
                                        href={githubUrl}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className={styles.creditSocialBtn}
                                        aria-label={`${dev.name} on GitHub`}
                                        title="GitHub"
                                    >
                                        <Github size={14} strokeWidth={2} aria-hidden="true" />
                                    </a>
                                )}
                                {linkedinUrl && (
                                    <a
                                        href={linkedinUrl}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className={styles.creditSocialBtn}
                                        aria-label={`${dev.name} on LinkedIn`}
                                        title="LinkedIn"
                                    >
                                        <Linkedin size={14} strokeWidth={2} aria-hidden="true" />
                                    </a>
                                )}
                            </div>
                        )}
                    </div>
                    <p className={styles.creditPopoverNote}>
                        {lead ? t.leadNote : t.contributorNote}
                    </p>
                </div>
            </div>

            <button
                type="button"
                className={styles.creditAvatarTrigger}
                onClick={onToggle}
                aria-label={`${dev.name} — ${lead ? t.leadBadge : t.contributorBadge}`}
                aria-expanded={isOpen}
            >
                <span className={`${styles.creditAvatarBtn} ${lead ? styles.creditAvatarLead : ''}`}>
                    {showPhoto ? (
                        <img
                            src={dev.image}
                            alt={dev.name || 'Developer'}
                            className={styles.creditAvatarImg}
                            loading="lazy"
                            decoding="async"
                            onError={onImgError}
                        />
                    ) : (
                        <span className={styles.creditAvatarInitials}>{getInitials(dev.name)}</span>
                    )}
                </span>
                <span className={lead ? styles.creditRolePillLead : styles.creditRoleText}>
                    {lead ? t.leadTag : t.conceptTag}
                </span>
            </button>
        </div>
    );
}

function FooterDeveloperCredits({ t }) {
    const [developers, setDevelopers] = useState([]);
    const [activeId, setActiveId] = useState(null);
    const [failedIds, setFailedIds] = useState({});
    const groupRef = useRef(null);

    useEffect(() => {
        let mounted = true;
        fetchWithCache('/api/developers', { ttlMs: 60 * 60 * 1000 })
            .then((data) => {
                if (!mounted || !Array.isArray(data?.developers)) return;
                const sorted = [...data.developers].sort((a, b) => {
                    const aLead = isLeadDeveloper(a) ? 0 : 1;
                    const bLead = isLeadDeveloper(b) ? 0 : 1;
                    return aLead - bLead;
                });
                setDevelopers(sorted);
            })
            .catch(() => {});
        return () => {
            mounted = false;
        };
    }, []);

    useEffect(() => {
        if (!activeId) return;
        const onDocClick = (e) => {
            if (groupRef.current && !groupRef.current.contains(e.target)) {
                setActiveId(null);
            }
        };
        const onKey = (e) => {
            if (e.key === 'Escape') setActiveId(null);
        };
        document.addEventListener('pointerdown', onDocClick);
        document.addEventListener('keydown', onKey);
        return () => {
            document.removeEventListener('pointerdown', onDocClick);
            document.removeEventListener('keydown', onKey);
        };
    }, [activeId]);

    if (!developers.length) return null;

    return (
        <div
            className={`${styles.creditsBlock} ${activeId ? styles.creditsBlockHovering : ''}`}
            ref={groupRef}
        >
            <span className={styles.creditsHeading}>{t.creditsHeading}</span>
            <div className={styles.creditsAvatars} role="list" aria-label={t.creditsHeading}>
                {developers.map((dev, idx) => {
                    const key = String(dev.id || dev._id || dev.name || idx);
                    const lead = isLeadDeveloper(dev);
                    const showDivider = idx === 1 && developers.length > 1;
                    // idx 0 center = 32px; divider adds 29px gap (12 + 1 + 4 + 12); subsequent gap = 12px
                    const caretLeft = idx === 0 ? '32px' : `${64 + 29 + (idx - 1) * 76 + 32}px`;
                    return (
                        <Fragment key={key}>
                            {showDivider && <span className={styles.creditsDivider} aria-hidden="true" />}
                            <CreditAvatar
                                dev={dev}
                                lead={lead}
                                caretLeft={caretLeft}
                                isOpen={activeId === key}
                                onOpen={() => setActiveId(key)}
                                onClose={() => setActiveId((prev) => (prev === key ? null : prev))}
                                onToggle={() => setActiveId((prev) => (prev === key ? null : key))}
                                failed={Boolean(failedIds[key])}
                                onImgError={() => setFailedIds((prev) => ({ ...prev, [key]: true }))}
                                t={t}
                            />
                        </Fragment>
                    );
                })}
            </div>
        </div>
    );
}

export default function Footer() {
    const { language } = useLanguage();
    const t = translations[language] || translations.en;

    return (
        <footer className={styles.footer}>
            <div className="container">
                <div className={styles.footerContent}>
                    <div className={styles.footerSection}>
                        <div className={styles.footerLogo}>
                            <div className={styles.logoIconImage}>
                                <Image src="/uploads/nss-logo.png" alt="NSS Logo" width={50} height={50} style={{ objectFit: 'contain' }} />
                            </div>
                            <div>
                                <h3 className={styles.footerTitle}>NSS MJCET</h3>
                                <p className={styles.footerMotto}>{t.motto}</p>
                            </div>
                        </div>
                        <p className={styles.footerDescription}>
                            {language === 'en'
                                ? 'National Service Scheme at Muffakham Jah College of Engineering & Technology, dedicated to community service and social development.'
                                : language === 'te'
                                    ? 'మొఫఖం జా కాలేజ్ ఆఫ్ ఇంజినీరింగ్ & టెక్నాలజీలో నేషనల్ సర్వీస్ స్కీమ్, సమాజ సేవ మరియు సామాజిక అభివృద్ధికి అంకితం.'
                                    : 'मुफक्खम जा कॉलेज ऑफ इंजीनियरिंग एंड टेक्नोलॉजी में राष्ट्रीय सेवा योजना, सामुदायिक सेवा और सामाजिक विकास के लिए समर्पित।'
                            }
                        </p>

                        <FooterDeveloperCredits t={t} />
                    </div>

                    <div className={styles.footerSection}>
                        <h4 className={styles.sectionTitle}>{t.contact}</h4>
                        <ul className={styles.contactInfo}>
                            <li>
                                <span className={styles.contactIcon}><MapPin size={16} /></span>
                                <div>
                                    <p>{t.address}</p>
                                    <p>{t.addressLine2}</p>
                                </div>
                            </li>
                            <li>
                                <span className={styles.contactIcon}><Mail size={16} /></span>
                                <a href="mailto:nssmjcet@mjcollege.ac.in">{t.email}</a>
                            </li>
                            <li>
                                <span className={styles.contactIcon}><Phone size={16} /></span>
                                <div style={{ display: 'flex', flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: '8px' }}>
                                    <p style={{ margin: 0 }}><span style={{ fontWeight: 600 }}>AYAN:</span> <a href="tel:+919963743377" style={{ textDecoration: 'none' }}>+91 99637 43377</a></p>
                                    <span style={{ color: 'rgba(0,0,0,0.2)', fontWeight: 300 }}>|</span>
                                    <p style={{ margin: 0 }}><span style={{ fontWeight: 600 }}>ADNAN:</span> <a href="tel:+919963893388" style={{ textDecoration: 'none' }}>+91 99638 93388</a></p>
                                </div>
                            </li>
                        </ul>
                    </div>

                    <div className={styles.footerSection}>
                        <h4 className={styles.sectionTitle}>{t.followUs}</h4>
                        <div className={styles.socialLinks}>
                            <a href="https://www.youtube.com/@NSSMJCET" target="_blank" rel="noopener noreferrer" className={styles.socialIcon} aria-label="YouTube">
                                <svg viewBox="0 0 24 24" fill="currentColor">
                                    <path d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z" />
                                </svg>
                            </a>
                            <a href="https://www.instagram.com/nssmjcet/" target="_blank" rel="noopener noreferrer" aria-label="Instagram" className={styles.socialIcon}>
                                <svg viewBox="0 0 24 24" fill="currentColor">
                                    <path d="M12 0C8.74 0 8.333.015 7.053.072 5.775.132 4.905.333 4.14.63c-.789.306-1.459.717-2.126 1.384S.935 3.35.63 4.14C.333 4.905.131 5.775.072 7.053.012 8.333 0 8.74 0 12s.015 3.667.072 4.947c.06 1.277.261 2.148.558 2.913.306.788.717 1.459 1.384 2.126.667.666 1.336 1.079 2.126 1.384.766.296 1.636.499 2.913.558C8.333 23.988 8.74 24 12 24s3.667-.015 4.947-.072c1.277-.06 2.148-.262 2.913-.558.788-.306 1.459-.718 2.126-1.384.666-.667 1.079-1.335 1.384-2.126.296-.765.499-1.636.558-2.913.06-1.28.072-1.687.072-4.947s-.015-3.667-.072-4.947c-.06-1.277-.262-2.149-.558-2.913-.306-.789-.718-1.459-1.384-2.126C21.319 1.347 20.651.935 19.86.63c-.765-.297-1.636-.499-2.913-.558C15.667.012 15.26 0 12 0zm0 2.16c3.203 0 3.585.016 4.85.071 1.17.055 1.805.249 2.227.415.562.217.96.477 1.382.896.419.42.679.819.896 1.381.164.422.36 1.057.413 2.227.057 1.266.07 1.646.07 4.85s-.015 3.585-.074 4.85c-.061 1.17-.256 1.805-.421 2.227-.224.562-.479.96-.899 1.382-.419.419-.824.679-1.38.896-.42.164-1.065.36-2.235.413-1.274.057-1.649.07-4.859.07-3.211 0-3.586-.015-4.859-.074-1.171-.061-1.816-.256-2.236-.421-.569-.224-.96-.479-1.379-.899-.421-.419-.69-.824-.9-1.38-.165-.42-.359-1.065-.42-2.235-.045-1.26-.061-1.649-.061-4.844 0-3.196.016-3.586.061-4.861.061-1.17.255-1.814.42-2.234.21-.57.479-.96.9-1.381.419-.419.81-.689 1.379-.898.42-.166 1.051-.361 2.221-.421 1.275-.045 1.65-.06 4.859-.06l.045.03zm0 3.678c-3.405 0-6.162 2.76-6.162 6.162 0 3.405 2.76 6.162 6.162 6.162 3.405 0 6.162-2.76 6.162-6.162 0-3.405-2.76-6.162-6.162-6.162zM12 16c-2.21 0-4-1.79-4-4s1.79-4 4-4 4 1.79 4 4-1.79 4-4 4zm7.846-10.405c0 .795-.646 1.44-1.44 1.44-.795 0-1.44-.646-1.44-1.44 0-.794.646-1.439 1.44-1.439.793-.001 1.44.645 1.44 1.439z" />
                                </svg>
                            </a>
                            <a href="https://www.linkedin.com/company/nss-mjcet1/" target="_blank" rel="noopener noreferrer" aria-label="LinkedIn" className={styles.socialIcon}>
                                <svg viewBox="0 0 24 24" fill="currentColor">
                                    <path d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433c-1.144 0-2.063-.926-2.063-2.065 0-1.138.92-2.063 2.063-2.063 1.14 0 2.064.925 2.064 2.063 0 1.139-.925 2.065-2.064 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z" />
                                </svg>
                            </a>
                            <a href="https://medium.com/@nssmjcet" target="_blank" rel="noopener noreferrer" aria-label="Medium" className={styles.socialIcon}>
                                <svg viewBox="0 0 24 24" fill="currentColor">
                                    <path d="M13.54 12a6.8 6.8 0 01-6.77 6.82A6.8 6.8 0 010 12a6.8 6.8 0 016.77-6.82A6.8 6.8 0 0113.54 12zm7.42 0c0 3.54-1.51 6.42-3.38 6.42-1.87 0-3.39-2.88-3.39-6.42s1.52-6.42 3.39-6.42 3.38 2.88 3.38 6.42M24 12c0 3.17-.53 5.75-1.19 5.75-.66 0-1.19-2.58-1.19-5.75s.53-5.75 1.19-5.75C23.47 6.25 24 8.83 24 12z" />
                                </svg>
                            </a>
                        </div>
                    </div>

                    <div className={styles.footerSection}>
                        <h4 className={styles.sectionTitle}>Find Us</h4>
                        <div className={styles.mapContainer}>
                            <iframe
                                src="https://maps.google.com/maps?q=Muffakham+Jah+College+of+Engineering+%26+Technology,+Road+No.+3,+Banjara+Hills,+Hyderabad,+Telangana+500034&t=&z=16&ie=UTF8&iwloc=&output=embed"
                                width="100%"
                                height="200"
                                style={{ border: 0, borderRadius: '12px 12px 0 0', display: 'block' }}
                                allowFullScreen
                                loading="lazy"
                                referrerPolicy="no-referrer-when-downgrade"
                                title="MJCET Location"
                            />
                            <a
                                href="https://maps.app.goo.gl/6NW8rS9rp4c3Fuwj7"
                                target="_blank"
                                rel="noopener noreferrer"
                                className={styles.mapLink}
                            >
                                <MapPin size={14} style={{ display: 'inline-block', verticalAlign: '-2px', marginRight: '4px' }} />
                                Open in Google Maps
                            </a>
                        </div>
                    </div>
                </div>

                <div className={styles.footerBottom}>
                    <p style={{ marginBottom: '0.5rem', opacity: 0.8, fontSize: '0.9rem' }}>
                        NSS MJCET – National Service Scheme of Muffakham Jah College of Engineering &amp; Technology, Hyderabad.
                    </p>
                    <p>{t.copyright}</p>
                    <p className={styles.footerBottomMotto} aria-label={t.motto}>
                        <span className={styles.mottoRule} aria-hidden="true" />
                        <span className={styles.mottoPrimary}>Not Me,</span>
                        <span className={styles.mottoItalic}>But You</span>
                    </p>
                </div>
            </div>
        </footer>
    );
}
