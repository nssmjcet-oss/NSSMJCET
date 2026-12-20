'use client';

import { useEffect, useRef, useState, useCallback } from 'react';

const DEFAULT_CHARS = '#@%&+*:;0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ';

/**
 * HRSE-inspired character/number scramble text component.
 * Animates characters through rolling symbols, numbers, and letters
 * before settling cleanly into the target string.
 */
export default function ScrambleText({
    text = '',
    active = true,
    triggerKey = 0,
    speed = 28,
    revealStep = 0.55,
    charset = DEFAULT_CHARS,
    className = '',
    style = undefined,
    as: Tag = 'span',
}) {
    const [display, setDisplay] = useState(text);
    const frameRef = useRef(null);
    const prefersReducedRef = useRef(false);

    useEffect(() => {
        if (typeof window !== 'undefined' && window.matchMedia) {
            prefersReducedRef.current = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        }
    }, []);

    const runScramble = useCallback(() => {
        if (frameRef.current) clearInterval(frameRef.current);
        if (!text || prefersReducedRef.current) {
            setDisplay(text);
            return;
        }

        let iteration = 0;
        const target = String(text);

        frameRef.current = setInterval(() => {
            const next = target
                .split('')
                .map((char, idx) => {
                    if (char === ' ' || char === '\n') return char;
                    if (idx < iteration) return target[idx];
                    return charset[Math.floor(Math.random() * charset.length)];
                })
                .join('');

            setDisplay(next);
            iteration += revealStep;

            if (iteration >= target.length) {
                clearInterval(frameRef.current);
                frameRef.current = null;
                setDisplay(target);
            }
        }, speed);
    }, [text, speed, revealStep, charset]);

    useEffect(() => {
        if (active) {
            runScramble();
        } else {
            if (frameRef.current) {
                clearInterval(frameRef.current);
                frameRef.current = null;
            }
            setDisplay(text);
        }
        return () => {
            if (frameRef.current) {
                clearInterval(frameRef.current);
                frameRef.current = null;
            }
        };
    }, [active, triggerKey, text, runScramble]);

    return (
        <Tag className={className} style={style}>
            {display}
        </Tag>
    );
}
