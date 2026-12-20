import { displayText } from '@/utils/display-text';

/**
 * Utility helpers for NSS MJCET 2.0 Team Page.
 * Classifies real database members strictly by their stored position/role
 * without inventing or fabricating members or LinkedIn URLs.
 */

export const PORTFOLIO_ORDER = [
    { key: 'HR', label: 'Human Resources', short: 'HR', match: (p) => p.includes('human resource') || /\bhr\b/.test(p) },
    { key: 'PR', label: 'Public Relations', short: 'PRO', match: (p) => p.includes('public relation') || /\bpro\b/.test(p) || /\bpr\b/.test(p) },
    { key: 'TECH', label: 'Technical', short: 'TECH', match: (p) => p.includes('tech') || p.includes('web') || p.includes('developer') || p.includes('software') },
    { key: 'EVENTS', label: 'Events', short: 'EVENTS', match: (p) => p.includes('event') },
    { key: 'MEDIA', label: 'Media', short: 'MEDIA', match: (p) => p.includes('media') || p.includes('photo') || p.includes('video') },
    { key: 'DESIGN', label: 'Design', short: 'DESIGN', match: (p) => p.includes('design') || p.includes('graphic') || p.includes('creative') },
    { key: 'DOC', label: 'Documentation', short: 'DOC', match: (p) => p.includes('document') || /\bdoc\b/.test(p) || p.includes('content') || p.includes('editorial') },
    { key: 'MARKETING', label: 'Marketing', short: 'MARKETING', match: (p) => p.includes('market') || p.includes('outreach') || p.includes('sponsor') },
    { key: 'LOGISTICS', label: 'Logistics', short: 'LOGISTICS', match: (p) => p.includes('logistic') || p.includes('operation') },
    { key: 'RESEARCH', label: 'Research & Development', short: 'R&D', match: (p) => p.includes('research') || p.includes('r&d') || p.includes('r & d') || p.includes('rnd') },
];

export function getMemberName(member, language = 'en') {
    if (!member) return '';
    return typeof member.name === 'object'
        ? member.name[language] || member.name.en || ''
        : member.name || '';
}

export function getMemberPosition(member, language = 'en') {
    if (!member) return '';
    return typeof member.position === 'object'
        ? member.position[language] || member.position.en || ''
        : member.position || '';
}

export function getMemberQuote(member, language = 'en') {
    if (!member?.quote) return '';
    const raw = typeof member.quote === 'object'
        ? member.quote[language] || member.quote.en || ''
        : member.quote || '';
    return displayText(raw).replace(/^["'\u201C\u201D]+|["'\u201C\u201D]+$/g, '').trim();
}

export function getValidLinkedIn(member) {
    const raw = member?.linkedin;
    if (!raw || typeof raw !== 'string') return null;
    const trimmed = raw.trim();
    if (!trimmed) return null;
    try {
        const url = new URL(/^https?:/i.test(trimmed) ? trimmed : `https://${trimmed}`);
        return /(^|\.)linkedin\.com$/i.test(url.hostname) && /^\/in\/[^/]+/i.test(url.pathname)
            ? url.href : null;
    } catch {
        return null;
    }
}

export function getMembershipLabel(role) {
    const r = (role || '').toLowerCase();
    if (r === 'gb' || r === 'governing body') return 'GOVERNING BODY';
    if (r === 'execom' || r === 'executive committee') return 'EXECUTIVE COMMITTEE';
    if (r === 'core') return 'CORE MEMBER';
    return 'NSS MEMBER';
}

export function getMemberInitials(nameStr) {
    return (nameStr || '')
        .split(' ')
        .filter(Boolean)
        .map((part) => part[0])
        .join('')
        .toUpperCase()
        .slice(0, 2) || 'NS';
}

// Match the English position stored with the member, even when the display
// language changes. Only groups with actual office bearers enter the index.
const OFFICES = [
    ['president', 'President', 'President', /^president$/],
    ['vice-president', 'Vice Presidents', 'Vice Presidents', /\bvice president\b|^vp$/],
    ['secretaries', 'Secretaries', 'Secretaries', /\bsecretar(y|ies)\b/],
    ['advisors', 'Advisors', 'Advisors', /\badvis[oe]rs?\b/],
    ['representatives', 'Chief Representatives', 'Representatives', /\brepresentatives?\b/],
    ['internal-affairs', 'Internal Affairs', 'CIA', /\binternal affairs\b|\bcia\b/],
    ['external-affairs', 'External Affairs', 'CEA', /\bexternal affairs\b|\bcea\b/],
    ['tech-captains', 'Tech Captains', 'Tech Captains', /\btech(nical)? captains?\b/],
    ['finance', 'Finance', 'CFO', /\bfinanc(e|ial)\b|\bcfo\b/],
];

export function groupByOffice(members) {
    const groups = new Map();
    for (const member of members) {
        const position = getMemberPosition(member).trim();
        const text = position.toLowerCase().replace(/[\s_-]+/g, ' ');
        const [key, label, short] = OFFICES.find(([, , , test]) => test.test(text))
            || [text.replaceAll(' ', '-') || 'other', position || 'Other', position || 'Other'];
        if (!groups.has(key)) groups.set(key, { key, label, short, members: [] });
        groups.get(key).members.push(member);
    }
    return Array.from(groups.values());
}

export function isPortfolioLead(member) {
    return /\blead\b/i.test(getMemberPosition(member));
}

export function detectPortfolio(member) {
    const raw = (getMemberPosition(member, 'en') || '').toLowerCase().trim();
    if (!raw) {
        return { key: 'GENERAL', label: 'Core & Executive', short: 'OTHER' };
    }
    for (const def of PORTFOLIO_ORDER) {
        if (def.match(raw)) {
            return { key: def.key, label: def.label, short: def.short };
        }
    }
    // Use stored position title cleanly if it doesn't match a preset bucket
    return { key: raw.toUpperCase().replace(/[^A-Z0-9]+/g, '_'), label: getMemberPosition(member, 'en'), short: getMemberPosition(member, 'en').toUpperCase() };
}

/**
 * Group non-GB members strictly by their actual portfolio while preserving
 * exact member order within each portfolio (ExeCom before Core if same order).
 */
export function groupByPortfolio(members = []) {
    const map = new Map();

    members.forEach((member) => {
        const pf = detectPortfolio(member);
        if (!map.has(pf.key)) {
            map.set(pf.key, { ...pf, members: [] });
        }
        map.get(pf.key).members.push(member);
    });

    // Order known portfolios canonically, then any custom ones alphabetically
    const orderedKeys = PORTFOLIO_ORDER.map((p) => p.key);
    const groups = Array.from(map.values()).sort((a, b) => {
        const ia = orderedKeys.indexOf(a.key);
        const ib = orderedKeys.indexOf(b.key);
        if (ia !== -1 && ib !== -1) return ia - ib;
        if (ia !== -1) return -1;
        if (ib !== -1) return 1;
        return a.label.localeCompare(b.label);
    });

    // Within each portfolio, preserve ExeCom first then Core, respecting stored `order`
    groups.forEach((g) => {
        g.members.sort((a, b) => {
            const ra = (a.role || '').toLowerCase() === 'execom' ? 0 : 1;
            const rb = (b.role || '').toLowerCase() === 'execom' ? 0 : 1;
            if (ra !== rb) return ra - rb;
            return (a.order ?? 999) - (b.order ?? 999);
        });
    });

    return groups;
}
