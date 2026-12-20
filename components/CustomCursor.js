'use client';

import { useEffect, useState, useRef } from 'react';
import styles from './CustomCursor.module.css';

export default function CustomCursor() {
    const wrapperRef = useRef(null);
    const dotRef = useRef(null);
    const ringRef = useRef(null);
    const [isHovering, setIsHovering] = useState(false);
    const [isPressed, setIsPressed] = useState(false);
    const [cursorLabel, setCursorLabel] = useState('');
    const [isHidden, setIsHidden] = useState(true);
    const [isTouch, setIsTouch] = useState(true);

    useEffect(() => {
        const check = () => {
            const coarse = window.matchMedia('(pointer: coarse)').matches;
            const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
            setIsTouch(coarse || reduced);
        };
        check();
        window.addEventListener('resize', check);
        return () => window.removeEventListener('resize', check);
    }, []);

    useEffect(() => {
        if (isTouch) return;

        const target = { x: -100, y: -100 };
        const ringPos = { x: -100, y: -100 };
        let rafId = null;

        const tick = () => {
            ringPos.x += (target.x - ringPos.x) * 0.16;
            ringPos.y += (target.y - ringPos.y) * 0.16;

            if (dotRef.current) {
                dotRef.current.style.transform = `translate3d(${target.x}px, ${target.y}px, 0) translate(-50%, -50%)`;
            }
            if (ringRef.current) {
                ringRef.current.style.transform = `translate3d(${ringPos.x}px, ${ringPos.y}px, 0) translate(-50%, -50%)`;
            }
            rafId = requestAnimationFrame(tick);
        };

        const handleMove = (e) => {
            target.x = e.clientX;
            target.y = e.clientY;
            if (isHidden) setIsHidden(false);
        };

        const handleOver = (e) => {
            const labelEl = e.target.closest?.('[data-cursor]');
            if (labelEl) {
                const lbl = labelEl.getAttribute('data-cursor') || '';
                setCursorLabel(lbl);
                setIsHovering(true);
                return;
            }
            const interactive = e.target.closest?.('a, button, [role="button"], select, summary');
            const textInput = e.target.closest?.('input, textarea');
            if (textInput) {
                setCursorLabel('');
                setIsHovering(false);
                setIsHidden(true);
                return;
            }
            setIsHidden(false);
            setCursorLabel('');
            setIsHovering(Boolean(interactive));
        };

        const handleDown = () => setIsPressed(true);
        const handleUp = () => setIsPressed(false);
        const handleLeave = () => setIsHidden(true);

        rafId = requestAnimationFrame(tick);
        window.addEventListener('mousemove', handleMove, { passive: true });
        window.addEventListener('mouseover', handleOver, { passive: true });
        window.addEventListener('mousedown', handleDown, { passive: true });
        window.addEventListener('mouseup', handleUp, { passive: true });
        document.addEventListener('mouseleave', handleLeave);

        return () => {
            if (rafId) cancelAnimationFrame(rafId);
            window.removeEventListener('mousemove', handleMove);
            window.removeEventListener('mouseover', handleOver);
            window.removeEventListener('mousedown', handleDown);
            window.removeEventListener('mouseup', handleUp);
            document.removeEventListener('mouseleave', handleLeave);
        };
    }, [isTouch, isHidden]);

    if (isTouch) return null;

    return (
        <div
            ref={wrapperRef}
            className={`${styles.cursorWrapper} ${isHidden ? styles.hidden : ''}`}
            aria-hidden="true"
        >
            <div
                ref={dotRef}
                className={`${styles.cursorDot} ${isHovering ? styles.hovering : ''} ${isPressed ? styles.pressed : ''}`}
            />
            <div
                ref={ringRef}
                className={`${styles.cursorRing} ${isHovering ? styles.ringHovering : ''} ${cursorLabel ? styles.ringLabeled : ''} ${isPressed ? styles.ringPressed : ''}`}
            >
                {cursorLabel && (
                    <span className={styles.cursorLabel}>{cursorLabel}</span>
                )}
            </div>
        </div>
    );
}
