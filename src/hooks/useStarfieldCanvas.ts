import { useEffect, type RefObject } from 'react';
import { parseHexOrRgb, rgba, type Rgb } from '../utils/cssColors';

interface SpaceTokens {
    bgMidnight: Rgb;
    bgNavyElevated: Rgb;
    purpleDeep: Rgb;
    purpleElectric: Rgb;
    lilacBright: Rgb;
    lilacSoft: Rgb;
    lilacMuted: Rgb;
    goldPrimary: Rgb;
    goldHover: Rgb;
}

type BackgroundTone = 'lilacBright' | 'lilacSoft' | 'lilacMuted' | 'goldPrimary';
type CursorTone = 'goldPrimary' | 'goldHover' | 'lilacBright';

interface EmittingStar {
    x: number;
    y: number;
    depth: number;
    radius: number;
    peakAlpha: number;
    age: number;
    lifespan: number;
    twinklePhase: number;
    twinkleSpeed: number;
    vx: number;
    vy: number;
    isFourPoint: boolean;
    tone: BackgroundTone;
}

interface SpaceRipple {
    x: number;
    y: number;
    radius: number;
    maxRadius: number;
    alpha: number;
    speed: number;
    lineWidth: number;
    isGold: boolean;
}

interface CursorStar {
    x: number;
    y: number;
    vx: number;
    vy: number;
    size: number;
    rotation: number;
    rotationSpeed: number;
    alpha: number;
    decay: number;
    tone: CursorTone;
}

const TOKEN_FALLBACKS: SpaceTokens = {
    bgMidnight: { r: 7, g: 9, b: 19 },         // --bg-midnight: #070913
    bgNavyElevated: { r: 13, g: 19, b: 43 },   // --bg-navy-elevated: #0d132b
    purpleDeep: { r: 59, g: 29, b: 122 },      // --purple-deep: #3b1d7a
    purpleElectric: { r: 124, g: 58, b: 237 }, // --purple-electric: #7c3aed
    lilacBright: { r: 235, g: 229, b: 255 },   // --lilac-bright: #ebe5ff
    lilacSoft: { r: 220, g: 211, b: 255 },     // --lilac-soft: #dcd3ff
    lilacMuted: { r: 155, g: 140, b: 224 },    // --lilac-muted: #9b8ce0
    goldPrimary: { r: 245, g: 196, b: 81 },    // --gold-primary: #f5c451
    goldHover: { r: 255, g: 217, b: 120 },     // --gold-hover: #ffd978
};

// Camera pan tuning constants
const MAX_PAN_X = 28;      // Max horizontal pixel shift foreground stars
const MAX_PAN_Y = 18;      // Max vertical pixel shift foreground stars
const CAMERA_EASE = 0.032; // Lower = slower, heavier camera glide
const SPAWN_BLEED = 40;    // Extra off-screen margin so panning never clips edges

// Pre-rendered star sprites
const SPRITE_SIZE = 128;
const SPRITE_STAR_RADIUS = 24;
const spriteCache = new Map<string, HTMLCanvasElement>();

function traceConcaveStar(
    ctx: CanvasRenderingContext2D,
    cx: number,
    cy: number,
    radius: number
): void {
    ctx.beginPath();
    ctx.moveTo(cx, cy - radius);
    ctx.quadraticCurveTo(cx, cy, cx + radius, cy);
    ctx.quadraticCurveTo(cx, cy, cx, cy + radius);
    ctx.quadraticCurveTo(cx, cy, cx - radius, cy);
    ctx.quadraticCurveTo(cx, cy, cx, cy - radius);
    ctx.closePath();
}

function getStarSprite(
    color: Rgb,
    isFourPoint: boolean,
    hasHalo: boolean
): HTMLCanvasElement {
    const key = `${color.r},${color.g},${color.b},${isFourPoint ? 1 : 0},${hasHalo ? 1 : 0}`;
    const cached = spriteCache.get(key);
    if (cached) return cached;

    const sprite = document.createElement('canvas');
    sprite.width = sprite.height = SPRITE_SIZE;
    const sctx = sprite.getContext('2d')!;
    const center = SPRITE_SIZE / 2;

    if (hasHalo) {
        const halo = sctx.createRadialGradient(
            center, center, 0,
            center, center, SPRITE_STAR_RADIUS * 2.4
        );
        halo.addColorStop(0, rgba(color, 0.35));
        halo.addColorStop(1, rgba(color, 0));
        sctx.fillStyle = halo;
        sctx.fillRect(0, 0, SPRITE_SIZE, SPRITE_SIZE);
    }

    if (isFourPoint) {
        traceConcaveStar(sctx, center, center, SPRITE_STAR_RADIUS);
        sctx.fillStyle = rgba(color, 1);
        sctx.fill();
    } else {
        sctx.beginPath();
        sctx.arc(center, center, SPRITE_STAR_RADIUS, 0, Math.PI * 2);
        sctx.fillStyle = rgba(color, 1);
        sctx.fill();
    }

    spriteCache.set(key, sprite);
    return sprite;
}

function spawnEmittingStar(
    width: number,
    height: number,
    preWarm = false
): EmittingStar {
    const roll = Math.random();
    const isFourPoint = roll > 0.78;

    const depth = isFourPoint
        ? 0.65 + Math.random() * 0.35
        : 0.22 + Math.random() * 0.63;

    let tone: BackgroundTone = 'lilacSoft';
    if (roll > 0.88) {
        tone = 'goldPrimary';
    } else if (roll > 0.62) {
        tone = 'lilacBright';
    } else if (depth < 0.45) {
        tone = 'lilacMuted';
    }

    const lifespan = 260 + Math.random() * 440;

    return {
        x: -SPAWN_BLEED + Math.random() * (width + SPAWN_BLEED * 2),
        y: -SPAWN_BLEED + Math.random() * (height + SPAWN_BLEED * 2),
        depth,
        radius: isFourPoint
            ? (3.2 + Math.random() * 3.8) * (0.75 + depth * 0.35)
            : 0.55 + depth * 1.35,
        peakAlpha:
            tone === 'lilacMuted'
                ? 0.32 + Math.random() * 0.28
                : 0.5 + depth * 0.45,
        age: preWarm ? Math.random() * lifespan : 0,
        lifespan,
        twinklePhase: Math.random() * Math.PI * 2,
        twinkleSpeed: 0.018 + Math.random() * 0.028,
        vx: (Math.random() - 0.5) * 0.05 * depth,
        vy: (-0.015 - Math.random() * 0.04) * depth,
        isFourPoint,
        tone,
    };
}

export function useStarfieldCanvas(
    containerRef: RefObject<HTMLElement | null>,
    canvasRef: RefObject<HTMLCanvasElement | null>
): void {
    useEffect(() => {
        const hero = containerRef.current;
        const canvas = canvasRef.current;
        if (!hero || !canvas) return;

        const ctx = canvas.getContext('2d');
        if (!ctx) return;

        const readTokens = (): SpaceTokens => {
            const styles = getComputedStyle(hero);
            return {
                bgMidnight: parseHexOrRgb(styles.getPropertyValue('--bg-midnight'), TOKEN_FALLBACKS.bgMidnight),
                bgNavyElevated: parseHexOrRgb(styles.getPropertyValue('--bg-navy-elevated'), TOKEN_FALLBACKS.bgNavyElevated),
                purpleDeep: parseHexOrRgb(styles.getPropertyValue('--purple-deep'), TOKEN_FALLBACKS.purpleDeep),
                purpleElectric: parseHexOrRgb(styles.getPropertyValue('--purple-electric'), TOKEN_FALLBACKS.purpleElectric),
                lilacBright: parseHexOrRgb(styles.getPropertyValue('--lilac-bright'), TOKEN_FALLBACKS.lilacBright),
                lilacSoft: parseHexOrRgb(styles.getPropertyValue('--lilac-soft'), TOKEN_FALLBACKS.lilacSoft),
                lilacMuted: parseHexOrRgb(styles.getPropertyValue('--lilac-muted'), TOKEN_FALLBACKS.lilacMuted),
                goldPrimary: parseHexOrRgb(styles.getPropertyValue('--gold-primary'), TOKEN_FALLBACKS.goldPrimary),
                goldHover: parseHexOrRgb(styles.getPropertyValue('--gold-hover'), TOKEN_FALLBACKS.goldHover),
            };
        };

        let tokens = readTokens();
        let width = 0;
        let height = 0;
        let skyGradient: CanvasGradient | null = null;

        let stars: EmittingStar[] = [];
        const ripples: SpaceRipple[] = [];
        const cursorStars: CursorStar[] = [];

        const pointer = {
            x: -9999,
            y: -9999,
            lastSpawnX: -9999,
            lastSpawnY: -9999,
            active: false,
        };

        const camera = { x: 0, y: 0, targetX: 0, targetY: 0 };

        const motionMql = window.matchMedia('(prefers-reduced-motion: reduce)');
        let prefersReducedMotion = motionMql.matches;
        let isVisible = true;
        let isTabVisible = !document.hidden;
        let rafId = 0;

        const shouldAnimate = () =>
            isVisible && isTabVisible && !prefersReducedMotion;

        const renderFrame = () => {
            const animating = shouldAnimate();

            if (animating) {
                camera.x += (camera.targetX - camera.x) * CAMERA_EASE;
                camera.y += (camera.targetY - camera.y) * CAMERA_EASE;
            }

            if (!skyGradient) {
                skyGradient = ctx.createLinearGradient(0, 0, 0, height);
                skyGradient.addColorStop(0, rgba(tokens.bgMidnight, 1));
                skyGradient.addColorStop(0.65, rgba(tokens.bgMidnight, 1));
                skyGradient.addColorStop(1, rgba(tokens.bgNavyElevated, 1));
            }
            ctx.fillStyle = skyGradient;
            ctx.fillRect(0, 0, width, height);

            const nebula1X = width * 0.28 + camera.x * 0.28;
            const nebula1Y = height * 0.34 + camera.y * 0.28;
            const primaryNebula = ctx.createRadialGradient(
                nebula1X, nebula1Y, width * 0.02,
                nebula1X, nebula1Y, Math.max(width, height) * 0.58
            );
            primaryNebula.addColorStop(0, rgba(tokens.purpleDeep, 0.32));
            primaryNebula.addColorStop(0.55, rgba(tokens.purpleDeep, 0.1));
            primaryNebula.addColorStop(1, rgba(tokens.bgMidnight, 0));
            ctx.fillStyle = primaryNebula;
            ctx.fillRect(0, 0, width, height);

            const nebula2X = width * 0.74 + camera.x * 0.42;
            const nebula2Y = height * 0.62 + camera.y * 0.42;
            const secondaryNebula = ctx.createRadialGradient(
                nebula2X, nebula2Y, width * 0.02,
                nebula2X, nebula2Y, Math.max(width, height) * 0.5
            );
            secondaryNebula.addColorStop(0, rgba(tokens.purpleElectric, 0.14));
            secondaryNebula.addColorStop(0.6, rgba(tokens.purpleDeep, 0.08));
            secondaryNebula.addColorStop(1, rgba(tokens.bgMidnight, 0));
            ctx.fillStyle = secondaryNebula;
            ctx.fillRect(0, 0, width, height);

            if (pointer.active && animating) {
                const cursorGlow = ctx.createRadialGradient(
                    pointer.x, pointer.y, 0,
                    pointer.x, pointer.y, 130
                );
                cursorGlow.addColorStop(0, rgba(tokens.purpleElectric, 0.14));
                cursorGlow.addColorStop(0.5, rgba(tokens.goldPrimary, 0.04));
                cursorGlow.addColorStop(1, rgba(tokens.bgMidnight, 0));
                ctx.fillStyle = cursorGlow;
                ctx.fillRect(0, 0, width, height);
            }

            for (let i = 0; i < stars.length; i++) {
                const star = stars[i];

                if (animating) {
                    star.age += 1;
                    star.twinklePhase += star.twinkleSpeed;
                    star.x += star.vx;
                    star.y += star.vy;

                    if (
                        star.age >= star.lifespan ||
                        star.x < -SPAWN_BLEED - 12 ||
                        star.x > width + SPAWN_BLEED + 12 ||
                        star.y < -SPAWN_BLEED - 12 ||
                        star.y > height + SPAWN_BLEED + 12
                    ) {
                        stars[i] = spawnEmittingStar(width, height, false);
                        continue;
                    }
                }

                const drawX = star.x + camera.x * star.depth;
                const drawY = star.y + camera.y * star.depth;

                const progress = star.age / star.lifespan;
                const emissionFade =
                    progress < 0.18
                        ? progress / 0.18
                        : progress > 0.82
                            ? (1 - progress) / 0.18
                            : 1;

                const twinkle = 0.68 + 0.32 * Math.sin(star.twinklePhase);
                const alpha = star.peakAlpha * emissionFade * twinkle;

                const sprite = getStarSprite(
                    tokens[star.tone],
                    star.isFourPoint,
                    star.isFourPoint
                );
                const drawSize = SPRITE_SIZE * (star.radius / SPRITE_STAR_RADIUS);

                ctx.globalAlpha = alpha;
                ctx.drawImage(
                    sprite,
                    drawX - drawSize / 2,
                    drawY - drawSize / 2,
                    drawSize,
                    drawSize
                );
            }
            ctx.globalAlpha = 1;

            for (let i = ripples.length - 1; i >= 0; i--) {
                const ripple = ripples[i];

                if (animating) {
                    ripple.radius += ripple.speed;
                    ripple.alpha *= 0.962;
                }

                if (ripple.radius >= ripple.maxRadius || ripple.alpha <= 0.012) {
                    ripples.splice(i, 1);
                    continue;
                }

                const strokeColor = ripple.isGold
                    ? tokens.goldPrimary
                    : tokens.lilacSoft;
                ctx.beginPath();
                ctx.arc(ripple.x, ripple.y, ripple.radius, 0, Math.PI * 2);
                ctx.strokeStyle = rgba(strokeColor, ripple.alpha);
                ctx.lineWidth = ripple.lineWidth;
                ctx.stroke();
            }

            for (let i = cursorStars.length - 1; i >= 0; i--) {
                const p = cursorStars[i];

                if (animating) {
                    p.x += p.vx;
                    p.y += p.vy;
                    p.vx *= 0.965;
                    p.vy *= 0.965;
                    p.rotation += p.rotationSpeed;
                    p.alpha -= p.decay;
                }

                if (p.alpha <= 0.015) {
                    cursorStars.splice(i, 1);
                    continue;
                }

                const sprite = getStarSprite(tokens[p.tone], true, false);
                const drawSize = SPRITE_SIZE * (p.size / SPRITE_STAR_RADIUS);

                ctx.save();
                ctx.translate(p.x, p.y);
                ctx.rotate(p.rotation);
                ctx.globalAlpha = p.alpha;
                ctx.drawImage(
                    sprite,
                    -drawSize / 2,
                    -drawSize / 2,
                    drawSize,
                    drawSize
                );
                ctx.restore();
            }
            ctx.globalAlpha = 1;
        };

        const render = () => {
            rafId = 0;
            renderFrame();
            if (shouldAnimate()) {
                rafId = requestAnimationFrame(render);
            }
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
            if (prefersReducedMotion && isVisible) {
                renderFrame();
            }
        };

        const resize = () => {
            const rect = hero.getBoundingClientRect();
            width = Math.max(1, rect.width);
            height = Math.max(1, rect.height);
            const dpr = Math.min(window.devicePixelRatio || 1, 2);

            canvas.width = Math.floor(width * dpr);
            canvas.height = Math.floor(height * dpr);
            ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

            tokens = readTokens();
            skyGradient = null;

            const densityCount = Math.min(
                210,
                Math.max(90, Math.floor((width * height) / 8000))
            );
            stars = Array.from({ length: densityCount }, () =>
                spawnEmittingStar(width, height, true)
            );

            syncLoop();
        };

        const emitCursorRippleAndStars = (x: number, y: number) => {
            ripples.push({
                x,
                y,
                radius: 6,
                maxRadius: 76 + Math.random() * 38,
                alpha: 0.48,
                speed: 1.35 + Math.random() * 0.4,
                lineWidth: 1.25,
                isGold: Math.random() > 0.65,
            });
            if (ripples.length > 24) ripples.shift();

            const count = 3 + Math.floor(Math.random() * 3);
            for (let i = 0; i < count; i++) {
                const angle = Math.random() * Math.PI * 2;
                const distFromCursor = 8 + Math.random() * 20;
                const driftSpeed = 0.25 + Math.random() * 0.65;
                const toneRoll = Math.random();

                cursorStars.push({
                    x: x + Math.cos(angle) * distFromCursor,
                    y: y + Math.sin(angle) * distFromCursor,
                    vx: Math.cos(angle) * driftSpeed,
                    vy: Math.sin(angle) * driftSpeed - 0.12,
                    size: 3.2 + Math.random() * 4.4,
                    rotation: (Math.random() - 0.5) * 0.5,
                    rotationSpeed: (Math.random() - 0.5) * 0.025,
                    alpha: 0.92,
                    decay: 0.014 + Math.random() * 0.011,
                    tone:
                        toneRoll > 0.55
                            ? 'goldPrimary'
                            : toneRoll > 0.25
                                ? 'goldHover'
                                : 'lilacBright',
                });
            }
            if (cursorStars.length > 100) {
                cursorStars.splice(0, cursorStars.length - 100);
            }
        };

        const handlePointerMove = (e: PointerEvent) => {
            const rect = hero.getBoundingClientRect();
            const x = e.clientX - rect.left;
            const y = e.clientY - rect.top;

            pointer.x = x;
            pointer.y = y;

            if (prefersReducedMotion) return;

            const normX = (x / width) * 2 - 1;
            const normY = (y / height) * 2 - 1;

            camera.targetX = -normX * MAX_PAN_X;
            camera.targetY = -normY * MAX_PAN_Y;

            if (!pointer.active) {
                pointer.active = true;
                pointer.lastSpawnX = x;
                pointer.lastSpawnY = y;
                emitCursorRippleAndStars(x, y);
                return;
            }

            const moved = Math.hypot(
                x - pointer.lastSpawnX,
                y - pointer.lastSpawnY
            );
            if (moved >= 22) {
                pointer.lastSpawnX = x;
                pointer.lastSpawnY = y;
                emitCursorRippleAndStars(x, y);
            }
        };

        const handlePointerLeave = () => {
            pointer.active = false;
            camera.targetX = 0;
            camera.targetY = 0;
        };

        hero.addEventListener('pointermove', handlePointerMove, { passive: true });
        hero.addEventListener('pointerleave', handlePointerLeave);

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
            syncLoop();
        };
        motionMql.addEventListener('change', handleMotionChange);

        return () => {
            if (rafId) cancelAnimationFrame(rafId);
            resizeObserver.disconnect();
            intersectionObserver.disconnect();
            document.removeEventListener('visibilitychange', handleVisibilityChange);
            motionMql.removeEventListener('change', handleMotionChange);
            hero.removeEventListener('pointermove', handlePointerMove);
            hero.removeEventListener('pointerleave', handlePointerLeave);
        };
    }, [containerRef, canvasRef]);
}