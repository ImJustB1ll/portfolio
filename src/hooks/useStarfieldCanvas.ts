import { useEffect, type RefObject } from 'react';
import { rgba } from '../utils/cssColors';
import {
    AUTO_REVEAL_RADIUS,
    AUTO_REVEAL_SPARKLE_EVERY,
    AUTO_WAVE_INITIAL_MAX_MS,
    AUTO_WAVE_INITIAL_MIN_MS,
    AUTO_WAVE_MAX_MS,
    AUTO_WAVE_MIN_MS,
    CAMERA_EASE,
    MAX_PAN_X,
    MAX_PAN_Y,
    MAX_REVEALS,
    MAX_TRAIL,
    PORTRAIT_DEPTH,
    SPAWN_BLEED,
    TRAIL_LIFETIME_MS,
    TRAIL_MIN_MOVE,
    readSpaceTokens,
    type AutoReveal,
    type CameraState,
    type CursorStar,
    type EmittingStar,
    type PointerState,
    type PortraitRect,
    type TrailPoint,
} from '../canvas/starfieldTypes';
import {
    computePortraitRect,
    drawCursorSparkles,
    drawEmittingStars,
    spawnEmittingStar,
} from '../canvas/starSprites';
import { PortraitRevealGL } from '../canvas/portraitRevealGl';

export function useStarfieldCanvas(
    containerRef: RefObject<HTMLElement | null>,
    canvasRef: RefObject<HTMLCanvasElement | null>,
    imageSrc?: string,
    halftoneSrc?: string
): void {
    useEffect(() => {
        const hero = containerRef.current;
        const canvas = canvasRef.current;
        if (!hero || !canvas) return;

        const ctx = canvas.getContext('2d');
        if (!ctx) return;
        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = 'low';

        const glRenderer = new PortraitRevealGL();

        let tokens = readSpaceTokens(hero);
        let width = 0;
        let height = 0;
        let dpr = 1;

        let cursorGlow: CanvasGradient | null = null;

        let halftoneImage: HTMLImageElement | null = null;
        let colorImage: HTMLImageElement | null = null;
        let portraitRect: PortraitRect | null = null;

        let stars: EmittingStar[] = [];
        const autoReveals: AutoReveal[] = [];
        const cursorStars: CursorStar[] = [];

        const pointer: PointerState = {
            x: -9999,
            y: -9999,
            active: false,
            strength: 0,
        };

        const pointerTrail: TrailPoint[] = [];
        let lastTrailX = -9999;
        let lastTrailY = -9999;

        const camera: CameraState = { x: 0, y: 0, targetX: 0, targetY: 0 };
        let nextAutoRevealAt = 0;
        let lastCamX = Number.NaN;
        let lastCamY = Number.NaN;

        const syncCameraCssVars = () => {
            const cx = Math.round(camera.x * 100) / 100;
            const cy = Math.round(camera.y * 100) / 100;
            if (cx === lastCamX && cy === lastCamY) return;
            lastCamX = cx;
            lastCamY = cy;
            hero.style.setProperty('--cam-x', `${cx}px`);
            hero.style.setProperty('--cam-y', `${cy}px`);
        };

        const syncPortraitCssVars = () => {
            if (!portraitRect) return;
            hero.style.setProperty('--portrait-y', `${Math.round(portraitRect.y * 100) / 100}px`);
            hero.style.setProperty('--portrait-h', `${Math.round(portraitRect.h * 100) / 100}px`);
        };

        const motionMql = window.matchMedia('(prefers-reduced-motion: reduce)');
        let prefersReducedMotion = motionMql.matches;
        let isVisible = true;
        let isTabVisible = !document.hidden;
        let rafId = 0;

        const shouldAnimate = () => isVisible && isTabVisible && !prefersReducedMotion;

        const rebuildCursorGradients = () => {
            cursorGlow = ctx.createRadialGradient(0, 0, 0, 0, 0, 145);
            cursorGlow.addColorStop(0, rgba(tokens.purpleElectric, 0.16));
            cursorGlow.addColorStop(0.5, rgba(tokens.goldPrimary, 0.05));
            cursorGlow.addColorStop(1, rgba(tokens.bgMidnight, 0));
        };

        const fillGradientBounded = (
            target: CanvasRenderingContext2D,
            grad: CanvasGradient,
            x: number,
            y: number,
            radius: number
        ) => {
            target.save();
            target.translate(x, y);
            target.fillStyle = grad;
            target.fillRect(-radius, -radius, radius * 2, radius * 2);
            target.restore();
        };

        // ── Sparkles ──
        const spawnCursorStars = (x: number, y: number, count: number) => {
            for (let i = 0; i < count; i++) {
                const angle = Math.random() * Math.PI * 2;
                const dist = 4 + Math.random() * 12;
                const drift = 0.22 + Math.random() * 0.55;
                const toneRoll = Math.random();

                cursorStars.push({
                    x: x + Math.cos(angle) * dist,
                    y: y + Math.sin(angle) * dist,
                    vx: Math.cos(angle) * drift,
                    vy: Math.sin(angle) * drift - 0.1,
                    size: 3.0 + Math.random() * 4.2,
                    rotation: (Math.random() - 0.5) * 0.5,
                    rotationSpeed: (Math.random() - 0.5) * 0.025,
                    alpha: 0.92,
                    decay: 0.014 + Math.random() * 0.011,
                    tone: toneRoll > 0.55 ? 'goldPrimary' : toneRoll > 0.25 ? 'goldHover' : 'lilacBright',
                });
            }
            if (cursorStars.length > 140) cursorStars.splice(0, cursorStars.length - 140);
        };

        // ── Auto reveals ──
        const spawnAutoReveal = () => {
            const ax = width * 0.15 + Math.random() * width * 0.7;
            const ay = height * 0.15 + Math.random() * height * 0.7;
            const bx = width * 0.15 + Math.random() * width * 0.7;
            const by = height * 0.15 + Math.random() * height * 0.7;

            const dist = Math.hypot(bx - ax, by - ay);
            if (dist < 40) return;

            const speed = 2.2 + Math.random() * 1.6;
            const lifespan = Math.max(60, Math.min(170, dist / speed));
            const vx = (bx - ax) / lifespan;
            const vy = (by - ay) / lifespan;

            autoReveals.push({
                x: ax,
                y: ay,
                vx,
                vy,
                age: 0,
                lifespan,
                radius: AUTO_REVEAL_RADIUS * (0.85 + Math.random() * 0.35),
                strength: 0,
                sparkleCounter: 0,
            });

            if (autoReveals.length > MAX_REVEALS - 1) {
                autoReveals.splice(0, autoReveals.length - (MAX_REVEALS - 1));
            }
        };

        const triggerAutoReveal = () => {
            const r = Math.random();
            const count = r < 0.2 ? 3 : r < 0.5 ? 2 : 1;
            for (let i = 0; i < count; i++) spawnAutoReveal();
        };

        const updateAutoReveals = () => {
            for (let i = autoReveals.length - 1; i >= 0; i--) {
                const r = autoReveals[i];
                r.age++;
                r.x += r.vx;
                r.y += r.vy;

                const t = r.age / r.lifespan;
                const fadeIn = Math.min(1, t / 0.12);
                const fadeOut = Math.min(1, (1 - t) / 0.25);
                r.strength = Math.min(fadeIn, fadeOut) * 0.85;

                r.sparkleCounter++;
                if (r.sparkleCounter >= AUTO_REVEAL_SPARKLE_EVERY) {
                    r.sparkleCounter = 0;
                    spawnCursorStars(r.x, r.y, 1);
                }

                if (r.age >= r.lifespan) autoReveals.splice(i, 1);
            }
        };

        // ── Pointer trail management ──
        const pushTrailPoint = (x: number, y: number) => {
            const now = performance.now();
            pointerTrail.push({ x, y, spawnTime: now });
            lastTrailX = x;
            lastTrailY = y;
            while (pointerTrail.length > MAX_TRAIL) pointerTrail.shift();
        };

        const cullTrail = (now: number) => {
            const cutoff = now - TRAIL_LIFETIME_MS;
            while (pointerTrail.length > 0 && pointerTrail[0].spawnTime < cutoff) {
                pointerTrail.shift();
            }
        };

        // ── Frame ──
        const renderFrame = () => {
            const animating = shouldAnimate();
            const now = performance.now();

            if (animating) {
                camera.x += (camera.targetX - camera.x) * CAMERA_EASE;
                camera.y += (camera.targetY - camera.y) * CAMERA_EASE;
                syncCameraCssVars();

                const targetStrength = pointer.active ? 1 : 0;
                pointer.strength += (targetStrength - pointer.strength) * 0.18;
                if (pointer.strength < 0.005) pointer.strength = 0;

                cullTrail(now);

                if (nextAutoRevealAt === 0) {
                    nextAutoRevealAt = now + AUTO_WAVE_INITIAL_MIN_MS +
                        Math.random() * (AUTO_WAVE_INITIAL_MAX_MS - AUTO_WAVE_INITIAL_MIN_MS);
                } else if (now >= nextAutoRevealAt) {
                    triggerAutoReveal();
                    nextAutoRevealAt = now + AUTO_WAVE_MIN_MS +
                        Math.random() * (AUTO_WAVE_MAX_MS - AUTO_WAVE_MIN_MS);
                }

                for (let i = 0; i < stars.length; i++) {
                    const s = stars[i];
                    s.age += 1;
                    s.twinklePhase += s.twinkleSpeed;
                    s.x += s.vx;
                    s.y += s.vy;

                    if (
                        s.age >= s.lifespan ||
                        s.x < -SPAWN_BLEED - 12 ||
                        s.x > width + SPAWN_BLEED + 12 ||
                        s.y < -SPAWN_BLEED - 12 ||
                        s.y > height + SPAWN_BLEED + 12
                    ) {
                        stars[i] = spawnEmittingStar(width, height, false);
                    }
                }

                updateAutoReveals();
            }

            // ── 1. Base 2D ──
            ctx.clearRect(0, 0, width, height);
            drawEmittingStars(ctx, stars, camera, tokens);

            if (portraitRect && halftoneImage) {
                ctx.drawImage(
                    halftoneImage,
                    portraitRect.x + camera.x * PORTRAIT_DEPTH,
                    portraitRect.y + camera.y * PORTRAIT_DEPTH,
                    portraitRect.w,
                    portraitRect.h
                );
            } else if (portraitRect && colorImage) {
                ctx.drawImage(
                    colorImage,
                    portraitRect.x + camera.x * PORTRAIT_DEPTH,
                    portraitRect.y + camera.y * PORTRAIT_DEPTH,
                    portraitRect.w,
                    portraitRect.h
                );
            }

            // ── 2. WebGL reveal composite ──
            if (
                portraitRect &&
                !prefersReducedMotion &&
                glRenderer.render({
                    portraitRect,
                    camera,
                    dpr,
                    pointer,
                    autoReveals,
                    pointerTrail,
                    now,
                })
            ) {
                ctx.drawImage(glRenderer.canvas, 0, 0, width, height);
            }

            // ── 3. Cursor glow ──
            if (animating && pointer.strength > 0.01 && cursorGlow) {
                ctx.save();
                ctx.globalAlpha = pointer.strength;
                fillGradientBounded(ctx, cursorGlow, pointer.x, pointer.y, 145);
                ctx.restore();
            }

            // ── 4. Sparkles ──
            drawCursorSparkles(ctx, cursorStars, tokens, animating);
        };

        const render = () => {
            rafId = 0;
            renderFrame();
            if (shouldAnimate()) rafId = requestAnimationFrame(render);
        };

        const syncLoop = () => {
            if (shouldAnimate()) {
                if (!rafId) rafId = requestAnimationFrame(render);
                return;
            }
            if (rafId) {
                cancelAnimationFrame(rafId);
                rafId = 0;
            }
            if (prefersReducedMotion && isVisible) renderFrame();
        };

        // ── Resize ──
        const resize = () => {
            const rect = hero.getBoundingClientRect();
            const w = Math.max(1, Math.floor(rect.width));
            const h = Math.max(1, Math.floor(rect.height));
            const newDpr = Math.min(window.devicePixelRatio || 1, 2);

            const sizeChanged = w !== width || h !== height || newDpr !== dpr;
            width = w;
            height = h;
            dpr = newDpr;

            canvas.width = Math.floor(width * dpr);
            canvas.height = Math.floor(height * dpr);
            ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

            glRenderer.resize(canvas.width, canvas.height);

            tokens = readSpaceTokens(hero);
            rebuildCursorGradients();

            if (sizeChanged) {
                portraitRect = computePortraitRect(width, height, halftoneImage, colorImage);
                syncPortraitCssVars();

                const densityCount = Math.min(
                    180,
                    Math.max(80, Math.floor((width * height) / 9000))
                );
                stars = Array.from({ length: densityCount }, () => spawnEmittingStar(width, height, true));

                nextAutoRevealAt = 0;
            }

            syncLoop();
        };

        // ── Pointer input ──
        const handlePointerMove = (e: PointerEvent) => {
            pointer.x = e.offsetX;
            pointer.y = e.offsetY;

            if (prefersReducedMotion) return;
            if (e.pointerType === 'touch') return;

            const normX = (pointer.x / width) * 2 - 1;
            const normY = (pointer.y / height) * 2 - 1;
            camera.targetX = -normX * MAX_PAN_X;
            camera.targetY = -normY * MAX_PAN_Y;

            if (!pointer.active) {
                pointer.active = true;
                lastTrailX = pointer.x;
                lastTrailY = pointer.y;
                spawnCursorStars(pointer.x, pointer.y, 2);
                return;
            }

            const ddx = pointer.x - lastTrailX;
            const ddy = pointer.y - lastTrailY;
            if (Math.hypot(ddx, ddy) >= TRAIL_MIN_MOVE) {
                pushTrailPoint(pointer.x, pointer.y);
            }

            if (Math.random() > 0.7) {
                spawnCursorStars(pointer.x, pointer.y, 1);
            }
        };

        const handlePointerEnd = () => {
            pointer.active = false;
            camera.targetX = 0;
            camera.targetY = 0;
        };

        hero.addEventListener('pointermove', handlePointerMove, { passive: true });
        hero.addEventListener('pointerleave', handlePointerEnd);
        hero.addEventListener('pointercancel', handlePointerEnd);
        hero.addEventListener('pointerup', handlePointerEnd);

        // ── Image loading ──
        let cancelled = false;
        const loadImage = (src: string): Promise<HTMLImageElement> =>
            new Promise((resolve, reject) => {
                const img = new Image();
                img.decoding = 'async';
                img.onload = () => resolve(img);
                img.onerror = reject;
                img.src = src;
            });

        if (imageSrc) {
            loadImage(imageSrc)
                .then((img) => {
                    if (cancelled) return;
                    colorImage = img;
                    portraitRect = computePortraitRect(width, height, halftoneImage, colorImage);
                    glRenderer.setColorImage(img);
                    if (!shouldAnimate()) renderFrame();
                })
                .catch((err) => console.warn('[useStarfieldCanvas] color portrait failed', err));
        }

        if (halftoneSrc) {
            loadImage(halftoneSrc)
                .then((img) => {
                    if (cancelled) return;
                    halftoneImage = img;
                    portraitRect = computePortraitRect(width, height, halftoneImage, colorImage);
                    if (!shouldAnimate()) renderFrame();
                })
                .catch((err) => console.warn('[useStarfieldCanvas] halftone portrait failed', err));
        }

        resize();

        const resizeObserver = new ResizeObserver(resize);
        resizeObserver.observe(hero);

        const intersectionObserver = new IntersectionObserver(
            ([entry]) => {
                isVisible = entry.isIntersecting;
                syncLoop();
            },
            { threshold: 0 }
        );
        intersectionObserver.observe(hero);

        const handleVisibilityChange = () => {
            isTabVisible = !document.hidden;
            syncLoop();
        };
        document.addEventListener('visibilitychange', handleVisibilityChange);

        const handleMotionChange = () => {
            prefersReducedMotion = motionMql.matches;
            if (prefersReducedMotion) {
                autoReveals.length = 0;
                cursorStars.length = 0;
                pointerTrail.length = 0;
                pointer.strength = 0;
                camera.x = 0;
                camera.y = 0;
                camera.targetX = 0;
                camera.targetY = 0;
                syncCameraCssVars();
            } else {
                nextAutoRevealAt = 0;
            }
            syncLoop();
        };
        motionMql.addEventListener('change', handleMotionChange);

        // ── Cleanup ──
        return () => {
            cancelled = true;
            if (rafId) cancelAnimationFrame(rafId);
            resizeObserver.disconnect();
            intersectionObserver.disconnect();
            document.removeEventListener('visibilitychange', handleVisibilityChange);
            motionMql.removeEventListener('change', handleMotionChange);
            hero.removeEventListener('pointermove', handlePointerMove);
            hero.removeEventListener('pointerleave', handlePointerEnd);
            hero.removeEventListener('pointercancel', handlePointerEnd);
            hero.removeEventListener('pointerup', handlePointerEnd);
            hero.style.removeProperty('--cam-x');
            hero.style.removeProperty('--cam-y');
            hero.style.removeProperty('--portrait-y');
            hero.style.removeProperty('--portrait-h');
            glRenderer.dispose();
        };
    }, [containerRef, canvasRef, imageSrc, halftoneSrc]);
}