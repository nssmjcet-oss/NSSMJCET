'use client';

import { useEffect, useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { useLanguage } from '@/contexts/LanguageContext';
import { fetchWithCache } from '@/utils/client-cache';
import GoverningBodyShowcase from '@/components/team/GoverningBodyShowcase';
import PortfolioDeck from '@/components/team/PortfolioDeck';
import { groupByPortfolio } from '@/components/team/TeamUtils';
import styles from './team.module.css';

const translations = {
    en: {
        eyebrow: 'NSS MJCET · DIRECTORY',
        title: 'The People Behind the Purpose',
        subtitle:
            'Every initiative begins with a volunteer. Meet the Governing Body, Executive Committee, and Core Team turning Not Me But You into action.',
        academicYear: 'Academic Year',
        loading: 'Loading team archive...',
        noMembers: 'No team members found for this academic year.',
    },
    te: {
        eyebrow: 'NSS MJCET · డైరెక్టరీ',
        title: 'లక్ష్యం వెనుక ఉన్న వ్యక్తులు',
        subtitle:
            'గవర్నింగ్ బాడీ, ఎగ్జిక్యూటివ్ కమిటీ మరియు కోర్ టీమ్ సభ్యులను కలవండి.',
        academicYear: 'విద్యా సంవత్సరం',
        loading: 'టీమ్ ఆర్కైవ్ లోడ్ అవుతోంది...',
        noMembers: 'ఈ సంవత్సరానికి టీమ్ సభ్యులు కనుగొనబడలేదు.',
    },
    hi: {
        eyebrow: 'NSS MJCET · निर्देशिका',
        title: 'उद्देश्य के पीछे के लोग',
        subtitle:
            'गवर्निंग बॉडी, कार्यकारी समिति और कोर टीम से मिलें जो "मैं नहीं बल्कि आप" को कार्य में बदलते हैं।',
        academicYear: 'शैक्षणिक वर्ष',
        loading: 'टीम आर्काइव लोड हो रहा है...',
        noMembers: 'इस वर्ष के लिए कोई टीम सदस्य नहीं मिला।',
    },
};

export default function TeamClient({
    initialMembers = [],
    currentYear = '2025-2026',
    allYears = ['2025-2026'],
}) {
    const { language } = useLanguage();
    const t = translations[language] || translations.en;

    const [selectedYear, setSelectedYear] = useState(currentYear);
    const [yearMembersMap, setYearMembersMap] = useState({ [currentYear]: initialMembers });
    const [loadingYear, setLoadingYear] = useState(false);

    const academicYears = useMemo(
        () => Array.from(new Set([currentYear, ...allYears])).sort((a, b) => a.localeCompare(b)),
        [currentYear, allYears]
    );

    // Fetch archived academic year lazily when toggled
    useEffect(() => {
        if (!yearMembersMap[selectedYear]) {
            setLoadingYear(true);
            fetchWithCache(`/api/team/archive?year=${encodeURIComponent(selectedYear)}`, {
                ttlMs: 60 * 1000,
            })
                .then((data) => {
                    if (data?.members) {
                        setYearMembersMap((prev) => ({ ...prev, [selectedYear]: data.members }));
                    }
                })
                .catch((err) => console.error('Failed to load archive year:', err))
                .finally(() => setLoadingYear(false));
        }
    }, [selectedYear, yearMembersMap]);

    const currentDisplayMembers = useMemo(
        () => yearMembersMap[selectedYear] || [],
        [yearMembersMap, selectedYear]
    );

    const gbsMembers = useMemo(
        () =>
            currentDisplayMembers
                .filter((m) => (m.role || '').toLowerCase() === 'gb')
                .sort((a, b) => (a.order ?? 999) - (b.order ?? 999)),
        [currentDisplayMembers]
    );

    const committeeMembers = useMemo(
        () =>
            currentDisplayMembers.filter((m) => {
                const r = (m.role || '').toLowerCase();
                return r === 'execom' || r === 'core' || (r !== 'gb' && r !== '');
            }),
        [currentDisplayMembers]
    );

    const portfolioGroups = useMemo(
        () => groupByPortfolio(committeeMembers),
        [committeeMembers]
    );

    return (
        <div className={styles.teamPage}>
            {/* 1. Editorial Team Introduction */}
            <header className={styles.heroIntro}>
                <div className={styles.heroMeta}>
                    <span>{t.eyebrow}</span>
                    <span>
                        {selectedYear} · {currentDisplayMembers.length} MEMBERS
                    </span>
                </div>

                <h1 className={styles.heroTitle}>
                    {language === 'en' ? <>The People Behind<br />the <em>Purpose</em></> : t.title}
                </h1>
                <p className={styles.heroSubtitle}>{t.subtitle}</p>

                {/* Preserved Academic Year Archive Switcher */}
                {academicYears.length > 1 && (
                    <div className={styles.yearBar}>
                        <span className={styles.yearLabel}>{t.academicYear}</span>
                        <div className={styles.yearSegmented} role="group" aria-label={t.academicYear}>
                            {academicYears.map((year) => {
                                const isActive = selectedYear === year;
                                return (
                                    <button
                                        key={year}
                                        type="button"
                                        aria-pressed={isActive}
                                        className={`${styles.yearBtn} ${isActive ? styles.yearBtnActive : ''}`}
                                        onClick={() => setSelectedYear(year)}
                                    >
                                        {isActive && (
                                            <motion.span
                                                layoutId="teamAcademicYearPill"
                                                className={styles.yearActivePill}
                                                transition={{ type: 'spring', stiffness: 460, damping: 34 }}
                                                aria-hidden="true"
                                            />
                                        )}
                                        <span className={styles.yearBtnText}>{year}</span>
                                    </button>
                                );
                            })}
                        </div>
                    </div>
                )}
            </header>

            {loadingYear && (
                <div className={styles.loadingBanner}>{t.loading}</div>
            )}

            {!loadingYear && currentDisplayMembers.length === 0 && (
                <div className={styles.emptyState}>{t.noMembers}</div>
            )}

            {gbsMembers.length > 0 && (
                <GoverningBodyShowcase
                    key={'gb-' + selectedYear}
                    members={gbsMembers}
                    language={language}
                />
            )}

            {portfolioGroups.length > 0 && (
                <PortfolioDeck
                    key={'committee-' + selectedYear}
                    groups={portfolioGroups}
                    language={language}
                />
            )}
        </div>
    );
}
