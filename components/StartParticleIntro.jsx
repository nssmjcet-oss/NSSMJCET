'use client';

import { useEffect, useRef, useState } from 'react';
import { useLanguage } from '@/contexts/LanguageContext';
import styles from './StartParticleIntro.module.css';

const logo = '/uploads/nss-logo.png';
const captions = {
    en: ['Volunteer moments', 'Enter gallery', 'Replay intro'],
    te: ['స్వచ్ఛంద సేవా క్షణాలు', 'గ్యాలరీ చూడండి', 'మళ్లీ చూడండి'],
    hi: ['स्वयंसेवा की झलकियाँ', 'गैलरी देखें', 'फिर से देखें'],
};
const clamp = (value) => Math.min(1, Math.max(0, value));

export default function StartParticleIntro({ sceneRef, onCompleteChange }) {
    const canvasRef = useRef(null);
    const { language } = useLanguage();
    const [title, enter, replay] = captions[language] || captions.en;
    const [complete, setComplete] = useState(false);
    const [sampled, setSampled] = useState(false);
    const enterRef = useRef(null);
    const replayRef = useRef(null);

    useEffect(() => {
        const scene = sceneRef.current;
        const canvas = canvasRef.current;
        const ctx = canvas.getContext('2d');
        const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
        const source = new Image();
        source.crossOrigin = 'anonymous';
        const pointer = { x: -9999, y: -9999, vx: 0, vy: 0, active: false };
        let lastPx = -9999;
        let lastPy = -9999;
        let particles = [];
        let width = 0;
        let height = 0;
        let targetProgress = 0;
        let smoothProgress = 0;
        let frame = 0;
        let previousFrame = 0;
        let ended = false;
        let ready = false;
        let disposed = false;

        document.documentElement.classList.add('nss-gallery-mode');
        document.body.classList.add('nss-gallery-mode');

        function draw(now) {
            frame = 0;
            if (!ctx || document.hidden || !ready || disposed) return;

            const delta = Math.min(3, (now - previousFrame) / (1000 / 60));
            previousFrame = now;
            smoothProgress += (targetProgress - smoothProgress) * (1 - .88 ** delta);
            const p = smoothProgress;
            scene.style.setProperty('--intro', p);

            const done = targetProgress >= 0.99 && p >= 0.97;
            if (ended !== done) {
                ended = done;
                setComplete(done);
                onCompleteChange(done);
            }

            ctx.clearRect(0, 0, width, height);
            if (p >= 0.992) {
                if (Math.abs(targetProgress - p) > 0.002) wake();
                return;
            }

            const time = now / 1000;
            const isMobile = width < 768;
            const repRadius = isMobile ? 95 : 155;
            const repRadiusSq = repRadius * repRadius;
            ctx.globalAlpha = Math.max(0, 1 - Math.pow(p, 1.55));
            const noMotion = reducedMotion.matches;

            for (let i = 0; i < particles.length; i++) {
                const pt = particles[i];

                // Outer ring lifts off earlier than inner wheel during scroll
                const delay = (1 - pt.normDist) * 0.24;
                const localP = Math.max(0, Math.min(1, (p - delay) / (1 - delay)));
                const disperse = Math.pow(localP, 1.32);

                // Subtle organic sand-grain shimmer (tighter on white lettering so it stays readable)
                const idleAmp = noMotion ? 0 : pt.isWhite ? 0.55 : 1.15 + pt.normDist * 1.1;
                const floatX = Math.sin(time * pt.orbitSpeed + pt.phase) * idleAmp;
                const floatY = Math.cos(time * pt.orbitSpeed * 0.9 + pt.phase) * idleAmp;

                const tx = pt.hx + floatX + (pt.sx - pt.hx) * disperse;
                const ty = pt.hy + floatY + (pt.sy - pt.hy) * disperse;

                // Strong interactive cursor dispersion with velocity swirl
                if (!noMotion && pointer.active && p < 0.85) {
                    const dx = pt.x - pointer.x;
                    const dy = pt.y - pointer.y;
                    const dSq = dx * dx + dy * dy;
                    if (dSq < repRadiusSq && dSq > 0.01) {
                        const dist = Math.sqrt(dSq);
                        const falloff = 1 - dist / repRadius;
                        const push = falloff * falloff * 11.5;
                        pt.vx += (dx / dist) * push + pointer.vx * falloff * 0.14;
                        pt.vy += (dy / dist) * push + pointer.vy * falloff * 0.14;
                    }
                }

                // Spring return toward target + smooth damping
                const spring = localP > 0.04 ? 0.12 : 0.085;
                pt.vx += (tx - pt.x) * spring;
                pt.vy += (ty - pt.y) * spring;
                pt.vx *= 0.82;
                pt.vy *= 0.82;
                pt.x += pt.vx;
                pt.y += pt.vy;

                const radius = pt.radius * (1 + disperse * 0.8);
                ctx.fillStyle = pt.color;
                if (radius <= 1.4) {
                    // At this size a subpixel stamp avoids building thousands of separate paths.
                    const half = radius * .89;
                    ctx.fillRect(pt.x - half, pt.y - half, half * 2, half * 2);
                } else {
                    ctx.beginPath();
                    ctx.arc(pt.x, pt.y, radius, 0, 2 * Math.PI);
                    ctx.fill();
                }
            }

            pointer.vx *= 0.8;
            pointer.vy *= 0.8;

            if (!ended && (!noMotion || Math.abs(targetProgress - smoothProgress) > 0.002)) {
                wake();
            }
        }

        function wake() {
            if (!frame && ready && !document.hidden && !disposed) {
                frame = requestAnimationFrame(draw);
            }
        }

        function sample() {
            if (!ctx || !source.naturalWidth || disposed) return;
            width = canvas.clientWidth || window.innerWidth;
            height = canvas.clientHeight || window.innerHeight;
            if (!width || !height) return;

            const dpr = Math.min(window.devicePixelRatio || 1, 2);
            canvas.width = Math.round(width * dpr);
            canvas.height = Math.round(height * dpr);
            ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

            const isMobile = width < 768;
            const logoDiameter = Math.min(width * (isMobile ? 0.72 : 0.48), height * 0.62, 460);
            const sampleSize = isMobile ? 160 : 256;

            const off = document.createElement('canvas');
            off.width = sampleSize;
            off.height = sampleSize;
            const octx = off.getContext('2d');
            if (!octx) return;

            octx.clearRect(0, 0, sampleSize, sampleSize);
            octx.drawImage(source, 0, 0, sampleSize, sampleSize);
            const data = octx.getImageData(0, 0, sampleSize, sampleSize).data;

            const cx = width / 2;
            const cy = height * 0.46;
            const scale = logoDiameter / sampleSize;
            const next = [];

            const step = 2;
            for (let y = 0; y < sampleSize; y += step) {
                for (let x = 0; x < sampleSize; x += step) {
                    const i = (y * sampleSize + x) * 4;
                    let r = data[i];
                    let g = data[i + 1];
                    let b = data[i + 2];
                    const a = data[i + 3];
                    if (a < 85) continue;

                    const lum = 0.299 * r + 0.587 * g + 0.114 * b;
                    const isWhite = lum > 175 && Math.max(r, g, b) - Math.min(r, g, b) < 55;
                    const isRed = r > g + 45 && r > b + 45;
                    const isBlue = b > r + 15 && b > g + 5;

                    // Keep authentic NSS colors while subtly lifting deep navy so it reads clearly on dark
                    if (isBlue && !isWhite) {
                        r = Math.min(255, Math.round(r * 1.45 + 22));
                        g = Math.min(255, Math.round(g * 1.45 + 34));
                        b = Math.min(255, Math.round(b * 1.65 + 78));
                        if ((x + y) % 4 === 0 && Math.random() < 0.42) continue;
                    } else if (isRed) {
                        r = Math.min(255, Math.round(r * 1.18 + 18));
                        g = Math.min(255, Math.round(g * 0.92));
                        b = Math.min(255, Math.round(b * 0.92));
                    } else if (isWhite) {
                        r = 250;
                        g = 249;
                        b = 245;
                    }

                    // Tighter jitter on white text/spokes for crisp readability, looser organic sand on ring
                    const jitterAmt = isWhite ? 0.22 : 0.65;
                    const jitterX = (Math.random() - 0.5) * scale * jitterAmt;
                    const jitterY = (Math.random() - 0.5) * scale * jitterAmt;
                    const hx = cx + (x - sampleSize / 2) * scale + jitterX;
                    const hy = cy + (y - sampleSize / 2) * scale + jitterY;

                    const dx = hx - cx;
                    const dy = hy - cy;
                    const normDist = Math.hypot(dx, dy) / (logoDiameter * 0.5);
                    const angle = Math.atan2(dy, dx);

                    // 3D spiral dispersion target on scroll
                    const swirl = angle + (Math.random() - 0.5) * 1.3 + normDist * 0.6;
                    const blastDist = Math.max(width, height) * (0.48 + Math.random() * 0.72) + normDist * 180;

                    next.push({
                        hx,
                        hy,
                        x: hx,
                        y: hy,
                        vx: 0,
                        vy: 0,
                        sx: cx + Math.cos(swirl) * blastDist,
                        sy: cy + Math.sin(swirl) * blastDist,
                        normDist: Math.min(1, normDist),
                        color: `rgba(${r},${g},${b},${isWhite ? .96 : isRed ? .92 : .78})`,
                        radius: isWhite
                            ? (isMobile ? 0.85 : 1.15)
                            : (isMobile ? 0.78 : 0.95) + Math.random() * 0.42,
                        phase: Math.random() * Math.PI * 2,
                        orbitSpeed: 0.65 + Math.random() * 1.3,
                        isWhite,
                    });
                }
            }

            // Cap cleanly for smooth 60fps while preserving white text sharpness
            const maxP = isMobile ? 3400 : 8800;
            if (next.length > maxP) {
                const whites = next.filter((p) => p.isWhite);
                const others = next.filter((p) => !p.isWhite);
                const keepOthers = Math.max(0, maxP - whites.length);
                const stride = others.length / Math.max(1, keepOthers);
                const thinned = [...whites];
                for (let k = 0; k < keepOthers; k++) {
                    thinned.push(others[Math.floor(k * stride)]);
                }
                particles = thinned;
            } else {
                particles = next;
            }

            ready = true;
            setSampled(true);
            wake();
        }

        function scroll() {
            const range = Math.max(1, scene.offsetHeight - window.innerHeight);
            targetProgress = clamp(-scene.getBoundingClientRect().top / range);
            wake();
        }

        function move(event) {
            if (lastPx !== -9999) {
                pointer.vx = Math.max(-28, Math.min(28, event.clientX - lastPx));
                pointer.vy = Math.max(-28, Math.min(28, event.clientY - lastPy));
            }
            lastPx = event.clientX;
            lastPy = event.clientY;
            pointer.x = event.clientX;
            pointer.y = event.clientY;
            pointer.active = true;
            wake();
        }

        function leave() {
            pointer.active = false;
            lastPx = -9999;
            lastPy = -9999;
            wake();
        }

        let resizeTimer = null;
        function resize() {
            clearTimeout(resizeTimer);
            resizeTimer = setTimeout(() => {
                sample();
                scroll();
            }, 150);
        }

        source.onload = sample;
        source.src = logo;
        scroll();
        window.addEventListener('scroll', scroll, { passive: true });
        window.addEventListener('resize', resize);
        window.addEventListener('pointermove', move, { passive: true });
        window.addEventListener('pointerdown', move, { passive: true });
        window.addEventListener('pointerup', leave);
        window.addEventListener('pointercancel', leave);
        document.addEventListener('pointerleave', leave);
        document.addEventListener('visibilitychange', wake);
        reducedMotion.addEventListener('change', resize);

        return () => {
            disposed = true;
            clearTimeout(resizeTimer);
            cancelAnimationFrame(frame);
            source.onload = null;
            window.removeEventListener('scroll', scroll);
            window.removeEventListener('resize', resize);
            window.removeEventListener('pointermove', move);
            window.removeEventListener('pointerdown', move);
            window.removeEventListener('pointerup', leave);
            window.removeEventListener('pointercancel', leave);
            document.removeEventListener('pointerleave', leave);
            document.removeEventListener('visibilitychange', wake);
            reducedMotion.removeEventListener('change', resize);
            document.documentElement.classList.remove('nss-gallery-mode');
            document.body.classList.remove('nss-gallery-mode');
        };
    }, [sceneRef, onCompleteChange]);

    function jump(toEnd) {
        const scene = sceneRef.current;
        window.scrollTo({
            top: toEnd ? scene.offsetTop + scene.offsetHeight - innerHeight : scene.offsetTop,
            behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth',
        });
    }

    return (
        <>
            <div className={styles.overlay} hidden={complete}>
                <div className={styles.vignette} />
                {!sampled && <img className={styles.fallback} src={logo} alt="" />}
                <canvas
                    ref={canvasRef}
                    className={styles.canvas}
                    role="img"
                    aria-label="National Service Scheme emblem formed from particles"
                />
                <div className={styles.introCopy}>
                    <h1>{title}</h1>
                    <button ref={enterRef} onClick={() => jump(true)}>
                        {enter} ↓
                    </button>
                </div>
            </div>
            {complete && (
                <button ref={replayRef} className={styles.replayBtn} onClick={() => jump(false)}>
                    ↑ {replay}
                </button>
            )}
        </>
    );
}
