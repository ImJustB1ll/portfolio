import { parseHexOrRgb, type Rgb } from '../utils/cssColors';

export interface SpaceTokens {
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

export type BackgroundTone = 'lilacBright' | 'lilacSoft' | 'lilacMuted' | 'goldPrimary';
export type CursorTone = 'goldPrimary' | 'goldHover' | 'lilacBright';

export interface EmittingStar {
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

export interface CursorStar {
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

export interface AutoReveal {
    x: number;
    y: number;
    vx: number;
    vy: number;
    age: number;
    lifespan: number;
    radius: number;
    strength: number;
    sparkleCounter: number;
}

export interface TrailPoint {
    x: number;         // CSS px
    y: number;         // CSS px
    spawnTime: number; // performance.now() at spawn
}

export interface PortraitRect {
    x: number;
    y: number;
    w: number;
    h: number;
}

export interface PointerState {
    x: number;
    y: number;
    active: boolean;
    strength: number;
}

export interface CameraState {
    x: number;
    y: number;
    targetX: number;
    targetY: number;
}

export const TOKEN_FALLBACKS: SpaceTokens = {
    bgMidnight: { r: 7, g: 9, b: 19 },
    bgNavyElevated: { r: 13, g: 19, b: 43 },
    purpleDeep: { r: 59, g: 29, b: 122 },
    purpleElectric: { r: 124, g: 58, b: 237 },
    lilacBright: { r: 235, g: 229, b: 255 },
    lilacSoft: { r: 220, g: 211, b: 255 },
    lilacMuted: { r: 155, g: 140, b: 224 },
    goldPrimary: { r: 245, g: 196, b: 81 },
    goldHover: { r: 255, g: 217, b: 120 },
};

export const MAX_PAN_X = 28;
export const MAX_PAN_Y = 18;
export const CAMERA_EASE = 0.032;
export const SPAWN_BLEED = 40;
export const PORTRAIT_DEPTH = 1.15;
export const BACKGROUND_PAN = 0.35;

// Mouse ball (the "hand" itself) — small, wake handles the rest
export const MOUSE_REVEAL_RADIUS = 80;

// Auto reveals (traveling circles)
export const AUTO_REVEAL_RADIUS = 95;
export const MAX_REVEALS = 12;
export const AUTO_WAVE_INITIAL_MIN_MS = 900;
export const AUTO_WAVE_INITIAL_MAX_MS = 1800;
export const AUTO_WAVE_MIN_MS = 900;
export const AUTO_WAVE_MAX_MS = 2400;
export const AUTO_REVEAL_SPARKLE_EVERY = 8;

// Wake / V-trail — the drag-through-water effect
export const MAX_TRAIL = 32;              // uniform array size (fixed, drives shader loop)
export const TRAIL_LIFETIME_MS = 900;     // how long a point survives before fully healing
export const TRAIL_MIN_MOVE = 6;          // CSS px between points (density)
export const WAKE_BASE_HALFWIDTH = 40;    // device px at head (fresh point)
export const WAKE_GROWTH_HALFWIDTH = 80;  // additional device px at tail (oldest point)

// Sprite cache
export const SPRITE_SIZE = 128;
export const SPRITE_STAR_RADIUS = 24;

export function readSpaceTokens(element: HTMLElement): SpaceTokens {
    const styles = getComputedStyle(element);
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
}