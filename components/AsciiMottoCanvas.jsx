'use client';

import { useEffect, useRef } from 'react';

const GLYPHS = ['#', '@', '%', '&', '+', '*', ':', '.', '0', '1', '2', '3'];

/**
 * Interactive ASCII Character-Grid Renderer for "NOT ME BUT YOU".
 * Constructs the monumental background motto from hundreds/thousands of
 * individually rendered monospace characters that scramble, react to the
 * cursor, and reconstruct smoothly.
 */
export default function AsciiMottoCanvas({
    opacity = 1,
    className = '',
}) {
    const canvasRef = useRef(null);
    const pointerRef = useRef({ x: -9999, y: -9999, active: false });

    useEffect(() => {
        const canvas = canvasRef.current;
        if (!canvas) return;
        const ctx = canvas.getContext('2d', { alpha: true });
        if (!ctx) return;

        const reducedMotion =
            typeof window !== 'undefined' &&
            window.matchMedia('(prefers-reduced-motion: reduce)').matches;

        let width = 0;
        let height = 0;
        let dpr = 1;
        let cells = [];
        let rafId = null;
        let inView = true;
        let frameCount = 0;

        const buildGrid = () => {
            const rect = canvas.parentElement?.getBoundingClientRect();
            width = Math.max(300, Math.floor(rect?.width || window.innerWidth));
            height = Math.max(360, Math.floor(rect?.height || window.innerHeight));
            dpr = Math.min(window.devicePixelRatio || 1, 2);

            canvas.width = width * dpr;
            canvas.height = height * dpr;
            canvas.style.width = `${width}px`;
            canvas.style.height = `${height}px`;
            ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

            const isMobile = width < 768;
            const step = isMobile ? 2.75 : width < 1200 ? 5 : 7;

            // Render bold motto mask onto an offscreen canvas
            const off = document.createElement('canvas');
            off.width = width;
            off.height = height;
            const octx = off.getContext('2d');
            if (!octx) return;

            octx.fillStyle = '#000000';
            octx.textAlign = 'center';
            octx.textBaseline = 'middle';

            // Keep one continuous line aligned with the center of the photo stack.
            const motto = 'NOT ME BUT YOU';
            octx.font = '900 120px "Bricolage Grotesque", "Figtree", sans-serif';
            const measured = octx.measureText(motto).width || 800;
            const fontSize = Math.min(height * .42, width * .94 / measured * 120);
            octx.font = `900 ${fontSize}px "Bricolage Grotesque", "Figtree", sans-serif`;
            octx.fillText(motto, width / 2, height / 2, width * .94);

            const img = octx.getImageData(0, 0, width, height).data;
            const nextCells = [];

            for (let y = step / 2; y < height; y += step) {
                for (let x = step / 2; x < width; x += step) {
                    const ix = Math.floor(x);
                    const iy = Math.floor(y);
                    const alpha = img[(iy * width + ix) * 4 + 3];
                    if (alpha > 110) {
                        const baseChar = GLYPHS[(Math.floor(x / step) + Math.floor(y / step)) % GLYPHS.length];
                        nextCells.push({
                            hx: x,
                            hy: y,
                            x,
                            y,
                            vx: 0,
                            vy: 0,
                            char: baseChar,
                            baseChar,
                            alpha: 0.22 + (alpha / 255) * 0.44,
                            phase: Math.random() * Math.PI * 2,
                        });
                    }
                }
            }

            cells = nextCells;
            canvas.dataset.step = String(step);
        };

        const render = () => {
            rafId = null;
            if (!inView || document.hidden) return;
            if (!reducedMotion) rafId = requestAnimationFrame(render);

            frameCount++;
            ctx.clearRect(0, 0, width, height);

            const step = Number(canvas.dataset.step || 10);
            ctx.font = `600 ${Math.max(4, step - 1)}px "DM Mono", "JetBrains Mono", ui-monospace, monospace`;
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';

            const ptr = pointerRef.current;
            const radius = width < 768 ? 85 : 135;
            const radiusSq = radius * radius;

            for (let i = 0; i < cells.length; i++) {
                const c = cells[i];

                // Gentle ambient character scramble on sparse subset
                if (!reducedMotion && frameCount % 9 === 0 && Math.random() < 0.018) {
                    c.char = GLYPHS[Math.floor(Math.random() * GLYPHS.length)];
                }

                // Cursor repulsion + dynamic scrambling near cursor
                if (!reducedMotion && ptr.active) {
                    const dx = c.x - ptr.x;
                    const dy = c.y - ptr.y;
                    const dSq = dx * dx + dy * dy;
                    if (dSq < radiusSq && dSq > 0.01) {
                        const dist = Math.sqrt(dSq);
                        const force = (1 - dist / radius) * 2.8;
                        c.vx += (dx / dist) * force;
                        c.vy += (dy / dist) * force;
                        if (Math.random() < 0.22) {
                            c.char = GLYPHS[Math.floor(Math.random() * GLYPHS.length)];
                        }
                    }
                }

                // Spring return to home position
                c.vx += (c.hx - c.x) * 0.085;
                c.vy += (c.hy - c.y) * 0.085;
                c.vx *= 0.82;
                c.vy *= 0.82;
                c.x += c.vx;
                c.y += c.vy;

                const displacement = Math.hypot(c.x - c.hx, c.y - c.hy);
                const inkAlpha = Math.min(0.9, c.alpha + displacement * 0.02);

                ctx.fillStyle = `rgba(18, 52, 37, ${inkAlpha.toFixed(3)})`;
                ctx.fillText(c.char, c.x, c.y);
            }
        };

        const handlePointerMove = (e) => {
            const rect = canvas.getBoundingClientRect();
            pointerRef.current = {
                x: e.clientX - rect.left,
                y: e.clientY - rect.top,
                active: true,
            };
        };

        const handlePointerLeave = () => {
            pointerRef.current.active = false;
        };

        let resizeTimer = null;
        const handleResize = () => {
            clearTimeout(resizeTimer);
            resizeTimer = setTimeout(() => { buildGrid(); wake(); }, 100);
        };

        const wake = () => {
            if (rafId !== null) cancelAnimationFrame(rafId);
            rafId = inView && !document.hidden ? requestAnimationFrame(render) : null;
        };
        const observer = new IntersectionObserver(([entry]) => {
            inView = entry.isIntersecting;
            wake();
        });
        observer.observe(canvas);
        document.addEventListener('visibilitychange', wake);
        buildGrid();
        wake();

        window.addEventListener('resize', handleResize);
        window.addEventListener('pointermove', handlePointerMove, { passive: true });
        document.addEventListener('mouseleave', handlePointerLeave);

        return () => {
            if (rafId) cancelAnimationFrame(rafId);
            clearTimeout(resizeTimer);
            observer.disconnect();
            document.removeEventListener('visibilitychange', wake);
            window.removeEventListener('resize', handleResize);
            window.removeEventListener('pointermove', handlePointerMove);
            document.removeEventListener('mouseleave', handlePointerLeave);
        };
    }, []);

    return (
        <canvas
            ref={canvasRef}
            className={className}
            aria-hidden="true"
            style={{
                opacity,
                transition: 'opacity 0.9s cubic-bezier(0.16, 1, 0.3, 1)',
                pointerEvents: 'none',
            }}
        />
    );
}
