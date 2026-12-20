'use client';

import { useRef } from 'react';
import { motion, useReducedMotion, useScroll, useTransform } from 'framer-motion';
import TeamMemberCard from './TeamMemberCard';
import { Backdrop, groupId, TeamDirectory } from './TeamDirectory';
import styles from './PortfolioDeck.module.css';

function PortfolioPortrait({ member, language, index }) {
    const ref = useRef(null);
    const reduce = useReducedMotion();
    const { scrollYProgress } = useScroll({ target: ref, offset: ['start end', 'end start'] });
    const y = useTransform(scrollYProgress, [0, .42, .65, 1], [index % 2 ? 40 : 22, 0, 0, -16]);
    const scale = useTransform(scrollYProgress, [0, .38, .68, 1], [.91, 1, 1, .96]);
    return (
        <div ref={ref} className={styles.cell}>
            <motion.div style={reduce ? undefined : { y, scale }}>
                <TeamMemberCard member={member} language={language} />
            </motion.div>
        </div>
    );
}

function Tier({ title, members, language }) {
    if (!members.length) return null;
    return (
        <div className={styles.tier}>
            <h3 className={styles.rank}>{title}<span>{String(members.length).padStart(2, '0')}</span></h3>
            <div className={styles.members}>
                {members.map((member, index) => (
                    <PortfolioPortrait key={member._id || member.id || index}
                        member={member} language={language} index={index} />
                ))}
            </div>
        </div>
    );
}

function Chapter({ group, language, number }) {
    const id = groupId(false, group);
    const executives = group.members.filter(m => m.role?.toLowerCase() === 'execom');
    const core = group.members.filter(m => m.role?.toLowerCase() === 'core');
    const others = group.members.filter(m => !['execom', 'core'].includes(m.role?.toLowerCase()));
    return (
        <section id={id} aria-labelledby={id + '-title'} className={styles.chapter}>
            <Backdrop id={id + '-title'} title={group.label}
                eyebrow={<><b>Portfolio {String(number).padStart(2,'0')}</b> · {group.members.length} {group.members.length === 1 ? 'member' : 'members'}</>} />
            <div className={styles.roster}>
                <Tier title="Executive Committee" members={executives} language={language} />
                <Tier title="Core Team" members={core} language={language} />
                <Tier title="Members" members={others} language={language} />
            </div>
        </section>
    );
}

export default function PortfolioDeck({ groups = [], language = 'en' }) {
    if (!groups.length) return null;
    return (
        <TeamDirectory groups={groups} language={language}>
            {selected => (selected ? [selected] : groups).map(group => (
                <Chapter key={group.key} group={group} language={language} number={groups.indexOf(group) + 1} />
            ))}
        </TeamDirectory>
    );
}
