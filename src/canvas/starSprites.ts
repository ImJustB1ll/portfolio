import { rgba, type Rgb } from '../utils/cssColors';
import {
    BACKGROUND_PAN,
    MAX_PAN_X,
    MAX_PAN_Y,
    PORTRAIT_DEPTH,
    SPAWN_BLEED,
    SPRITE_SIZE,
    SPRITE_STAR_RADIUS,
    type BackgroundTone,
    type CameraState,
    type CursorStar,
    type EmittingStar,
    type PortraitRect,
    type SpaceTokens,
} from './starfieldTypes';

export interface BakedBackground {
    canvas: HTMLCanvasElement | null;
    padX: number;
    padY: number;
}

const spriteCache = new Map<string, HTMLCanvasElement>();

function traceConcaveStar(ctx: CanvasRenderingContext2D, cx: number, cy: number, radius: number): void {
    ctx.beginPath();
    ctx.moveTo(cx, cy - radius);
    ctx.quadraticCurveTo(cx, cy, cx + radius, cy);
    ctx.quadraticCurveTo(cx, cy, cx, cy + radius);
    ctx.quadraticCurveTo(cx, cy, cx - radius, cy);
    ctx.quadraticCurveTo(cx, cy, cx, cy - radius);
    ctx.closePath();
}

export function getStarSprite(color: Rgb, isFourPoint: boolean, hasHalo: boolean): HTMLCanvasElement {
    const key = `${color.r},${color.g},${color.b},${isFourPoint ? 1 : 0},${hasHalo ? 1 : 0}`;
    const cached = spriteCache.get(key);
    if (cached) return cached;

    const sprite = document.createElement('canvas');
    sprite.width = sprite.height = SPRITE_SIZE;
    const sctx = sprite.getContext('2d')!;
    const center = SPRITE_SIZE / 2;

    if (hasHalo) {
        const halo = sctx.createRadialGradient(center, center, 0, center, center, SPRITE_STAR_RADIUS * 2.4);
        halo.addColorStop(0, rgba(color, 0.35));
        halo.addColorStop(1, rgba(color, 0));
        sctx.fillStyle = halo;
        sctx.fillRect(0, 0, SPRITE_SIZE, SPRITE_SIZE);
    }

    if (isFourPoint) {
        traceConcaveStar(sctx, center, center, SPRITE_STAR_RADIUS);
    } else {
        sctx.beginPath();
        sctx.arc(center, center, SPRITE_STAR_RADIUS, 0, Math.PI * 2);
    }
    sctx.fillStyle = rgba(color, 1);
    sctx.fill();

    spriteCache.set(key, sprite);
    return sprite;
}

export function spawnEmittingStar(width: number, height: number, preWarm = false): EmittingStar {
    const roll = Math.random();
    const isFourPoint = roll > 0.78;
    const depth = isFourPoint ? 0.65 + Math.random() * 0.35 : 0.22 + Math.random() * 0.63;

    let tone: BackgroundTone = 'lilacSoft';
    if (roll > 0.88) tone = 'goldPrimary';
    else if (roll > 0.62) tone = 'lilacBright';
    else if (depth < 0.45) tone = 'lilacMuted';

    const lifespan = 260 + Math.random() * 440;

    return {
        x: -SPAWN_BLEED + Math.random() * (width + SPAWN_BLEED * 2),
        y: -SPAWN_BLEED + Math.random() * (height + SPAWN_BLEED * 2),
        depth,
        radius: isFourPoint
            ? (3.2 + Math.random() * 3.8) * (0.75 + depth * 0.35)
            : 0.55 + depth * 1.35,
        peakAlpha: tone === 'lilacMuted' ? 0.32 + Math.random() * 0.28 : 0.5 + depth * 0.45,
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

export function bakeNebulaBackground(
    existingCanvas: HTMLCanvasElement | null,
    width: number,
    height: number,
    dpr: number,
    tokens: SpaceTokens
): BakedBackground {
    const padX = Math.ceil(MAX_PAN_X * BACKGROUND_PAN) + 8;
    const padY = Math.ceil(MAX_PAN_Y * BACKGROUND_PAN) + 8;

    const bgW = width + padX * 2;
    const bgH = height + padY * 2;

    const canvas = existingCanvas ?? document.createElement('canvas');
    canvas.width = Math.ceil(bgW * dpr);
    canvas.height = Math.ceil(bgH * dpr);

    const bctx = canvas.getContext('2d');
    if (!bctx) return { canvas: null, padX, padY };

    bctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    bctx.clearRect(0, 0, bgW, bgH);

    const sky = bctx.createLinearGradient(0, 0, 0, bgH);
    sky.addColorStop(0, rgba(tokens.bgMidnight, 1));
    sky.addColorStop(0.65, rgba(tokens.bgMidnight, 1));
    sky.addColorStop(1, rgba(tokens.bgNavyElevated, 1));
    bctx.fillStyle = sky;
    bctx.fillRect(0, 0, bgW, bgH);

    const diag = Math.max(bgW, bgH);

    const ax = width * 0.28 + padX;
    const ay = height * 0.34 + padY;
    const nebA = bctx.createRadialGradient(ax, ay, width * 0.02, ax, ay, diag * 0.58);
    nebA.addColorStop(0, rgba(tokens.purpleDeep, 0.32));
    nebA.addColorStop(0.55, rgba(tokens.purpleDeep, 0.1));
    nebA.addColorStop(1, rgba(tokens.bgMidnight, 0));
    bctx.fillStyle = nebA;
    bctx.fillRect(0, 0, bgW, bgH);

    const bx = width * 0.74 + padX;
    const by = height * 0.62 + padY;
    const nebB = bctx.createRadialGradient(bx, by, width * 0.02, bx, by, diag * 0.5);
    nebB.addColorStop(0, rgba(tokens.purpleElectric, 0.14));
    nebB.addColorStop(0.6, rgba(tokens.purpleDeep, 0.08));
    nebB.addColorStop(1, rgba(tokens.bgMidnight, 0));
    bctx.fillStyle = nebB;
    bctx.fillRect(0, 0, bgW, bgH);

    return { canvas, padX, padY };
}

export function computePortraitRect(
    width: number,
    height: number,
    halftoneImage: HTMLImageElement | null,
    colorImage: HTMLImageElement | null
): PortraitRect | null {
    const ref = halftoneImage || colorImage;
    if (!ref || !ref.naturalWidth || !ref.naturalHeight) return null;

    const refW = ref.naturalWidth;
    const refH = ref.naturalHeight;
    const maxW = Math.min(width * 0.98, 865);
    const maxH = height * 0.95;
    const scale = Math.min(maxW / refW, maxH / refH);

    const drawW = Math.max(1, Math.round(refW * scale));
    const drawH = Math.max(1, Math.round(refH * scale));
    const drawX = Math.round((width - drawW) / 2);
    const drawY = Math.round(height - drawH + Math.ceil(MAX_PAN_Y * PORTRAIT_DEPTH));

    return { x: drawX, y: drawY, w: drawW, h: drawH };
}

export function drawEmittingStars(
    ctx: CanvasRenderingContext2D,
    stars: readonly EmittingStar[],
    camera: CameraState,
    tokens: SpaceTokens
): void {
    for (let i = 0; i < stars.length; i++) {
        const star = stars[i];
        const drawX = star.x + camera.x * star.depth;
        const drawY = star.y + camera.y * star.depth;

        const progress = star.age / star.lifespan;
        const fade = progress < 0.18
            ? progress / 0.18
            : progress > 0.82
                ? (1 - progress) / 0.18
                : 1;
        const twinkle = 0.68 + 0.32 * Math.sin(star.twinklePhase);
        const alpha = star.peakAlpha * fade * twinkle;

        const sprite = getStarSprite(tokens[star.tone], star.isFourPoint, star.isFourPoint);
        const drawSize = SPRITE_SIZE * (star.radius / SPRITE_STAR_RADIUS);

        ctx.globalAlpha = alpha;
        ctx.drawImage(sprite, drawX - drawSize / 2, drawY - drawSize / 2, drawSize, drawSize);
    }
    ctx.globalAlpha = 1;
}

export function drawCursorSparkles(
    ctx: CanvasRenderingContext2D,
    cursorStars: CursorStar[],
    tokens: SpaceTokens,
    animating: boolean
): void {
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
        ctx.drawImage(sprite, -drawSize / 2, -drawSize / 2, drawSize, drawSize);
        ctx.restore();
    }
    ctx.globalAlpha = 1;
}