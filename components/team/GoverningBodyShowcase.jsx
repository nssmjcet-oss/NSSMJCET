'use client';

import { useMemo, useRef } from 'react';
import { motion, useReducedMotion, useScroll, useTransform } from 'framer-motion';
import { Backdrop, TeamDirectory, groupId } from './TeamDirectory';
import TeamMemberCard from './TeamMemberCard';
import { groupByOffice } from './TeamUtils';
import styles from './GoverningBodyShowcase.module.css';

function PassingPortrait({ member, index, language }) {
    const ref = useRef(null);
    const reduce = useReducedMotion();
    const { scrollYProgress } = useScroll({ target: ref, offset: ['start end', 'end start'] });
    const scale = useTransform(scrollYProgress, [0, .5, 1], [.94, 1, 1.06]);
    const x = useTransform(scrollYProgress, [0, 1], index % 2 ? ['-4%', '4%'] : ['4%', '-4%']);
    const drift = useTransform(scrollYProgress, [0, .5, 1], ['6%', '0%', '-5%']);
    return (
        <div className={styles.portrait}>
            <div ref={ref}>
                <motion.div style={reduce ? undefined : { scale, x, y: drift }}>
                    <TeamMemberCard member={member} language={language} variant="gb" priority={index < 2} />
                </motion.div>
            </div>
        </div>
    );
}

export default function GoverningBodyShowcase({ members = [], language = 'en' }) {
    const offices = useMemo(() => groupByOffice(members), [members]);
    if (!members.length) return null;
    return (
        <TeamDirectory groups={offices} language={language} isGB>
            {office => {
                const visible = office?.members || members;
                return (
                    <div id={office ? groupId(true, office) : undefined} className={styles.chapter}>
                        <Backdrop id="gb-heading" title={office?.label || 'Governing Body'}
                            eyebrow={<><b>{office ? 'Governing Body' : 'NSS MJCET'}</b> · {visible.length} {visible.length === 1 ? 'office bearer' : 'office bearers'}</>} />
                        <div className={office ? styles.focused : styles.lineup}>
                            {visible.map((member, idx) => (
                                <PassingPortrait key={member._id || member.id || idx} member={member}
                                    language={language} index={idx} />
                            ))}
                        </div>
                    </div>
                );
            }}
        </TeamDirectory>
    );
}
