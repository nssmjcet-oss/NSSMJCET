'use client';

import { useRef } from 'react';
import { motion, useScroll, useTransform } from 'framer-motion';
import TeamMemberCard from './TeamMemberCard';
import styles from './PortfolioChapter.module.css';

function AnimatedGridCard({ member, idx, cols, rows, language, variant, scrollYProgress, priority }) {
    const col = idx % cols;
    const row = Math.floor(idx / cols);

    // Direction vector AWAY from the grid center for crisp converge → hold → scatter
    const relX = col - (cols - 1) / 2;
    const relY = row - (rows - 1) / 2;
    const dirX = relX === 0 ? (idx % 2 === 0 ? -0.45 : 0.45) : relX;
    const dirY = relY === 0 ? (idx % 2 === 0 ? -0.55 : 0.55) : relY;

    const startX = dirX * 260;
    const startY = dirY * 180 + 160;
    const endX = dirX * 280;
    const endY = dirY * 190 - 170;
    const rot = (idx % 2 === 0 ? -1 : 1) * (4 + (idx % 3) * 2);

    // STRICT one-way timeline:
    // 0.00 → 0.28 : converge INTO exact non-overlapping CSS grid cell
    // 0.28 → 0.72 : hold perfectly STILL in the grid so every face & name is clear
    // 0.72 → 1.00 : scatter OUTWARD & fade completely to 0 BEFORE next portfolio enters
    const x = useTransform(scrollYProgress, [0, 0.28, 0.72, 1], [startX, 0, 0, endX]);
    const y = useTransform(scrollYProgress, [0, 0.28, 0.72, 1], [startY, 0, 0, endY]);
    const scale = useTransform(scrollYProgress, [0, 0.28, 0.72, 1], [0.76, 1, 1, 0.76]);
    const rotate = useTransform(scrollYProgress, [0, 0.28, 0.72, 1], [rot, 0, 0, -rot]);
    const opacity = useTransform(scrollYProgress, [0, 0.16, 0.84, 0.98], [0, 1, 1, 0]);

    const isStaggered = cols === 3 && col === 1;

    return (
        <motion.div
            className={`${styles.cardWrap} ${isStaggered ? styles.staggerDown : ''}`}
            style={{ x, y, scale, rotate, opacity }}
        >
            <TeamMemberCard
                member={member}
                language={language}
                variant={variant}
                priority={priority}
            />
        </motion.div>
    );
}

/**
 * Exact Converge → Hold → Scatter Portfolio Chapter.
 * Uses a real CSS Grid inside the pinned stage so cards can NEVER overlap
 * during the hold phase, then cleanly scatter out before the next portfolio.
 */
export default function PortfolioChapter({
    group,
    chapterIndex = 0,
    language = 'en',
    variant = 'light',
}) {
    const trackRef = useRef(null);
    const { scrollYProgress } = useScroll({
        target: trackRef,
        offset: ['start start', 'end end'],
    });

    const titleScale = useTransform(scrollYProgress, [0, 0.3, 0.7, 1], [0.88, 1, 1, 1.12]);
    const titleOpacity = useTransform(scrollYProgress, [0, 0.18, 0.82, 1], [0.18, 0.92, 0.92, 0.1]);
    const barScale = useTransform(scrollYProgress, [0, 1], [0, 1]);

    const members = group?.members || [];
    if (members.length === 0) return null;

    const count = members.length;
    const cols = count === 1 ? 1 : count === 2 ? 2 : count === 3 ? 3 : count <= 6 ? 3 : 4;
    const rows = Math.ceil(count / cols);
    const colClass =
        cols === 1 ? styles.cols1 : cols === 2 ? styles.cols2 : cols === 3 ? styles.cols3 : styles.cols4;

    const label = group.label || group.short;

    return (
        <section
            ref={trackRef}
            id={`portfolio-${group.key.toLowerCase()}`}
            className={`${styles.chapter} ${variant === 'dark' ? styles.chapterDark : styles.chapterLight}`}
            aria-label={label}
        >
            <div className={styles.scrollTrack}>
                <div className={styles.stickyStage}>
                    <div className={styles.metaBar}>
                        <span>{String(chapterIndex + 2).padStart(2, '0')} / PORTFOLIO</span>
                        <span>
                            {count} {count === 1 ? 'MEMBER' : 'MEMBERS'}
                        </span>
                    </div>

                    <motion.div
                        className={styles.headingLayer}
                        style={{ scale: titleScale, opacity: titleOpacity }}
                    >
                        <h2 className={styles.portfolioTitle}>{label}</h2>
                    </motion.div>

                    <div className={`${styles.gridWrap} ${colClass}`}>
                        {members.map((member, idx) => (
                            <AnimatedGridCard
                                key={member._id || member.id || idx}
                                member={member}
                                idx={idx}
                                cols={cols}
                                rows={rows}
                                language={language}
                                variant={variant}
                                scrollYProgress={scrollYProgress}
                                priority={chapterIndex === 0 && idx < 4}
                            />
                        ))}
                    </div>

                    <div className={styles.progressTrack}>
                        <motion.div
                            className={styles.progressFill}
                            style={{ scaleX: barScale }}
                        />
                    </div>
                </div>
            </div>
        </section>
    );
}
