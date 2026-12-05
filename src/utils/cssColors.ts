export interface Rgb {
    r: number;
    g: number;
    b: number;
}

export function parseHexOrRgb(raw: string, fallback: Rgb): Rgb {
    const value = raw.trim();
    if (!value) return fallback;

    if (value.startsWith('#')) {
        const hex = value.slice(1);
        if (hex.length === 3) {
            return {
                r: parseInt(hex[0] + hex[0], 16),
                g: parseInt(hex[1] + hex[1], 16),
                b: parseInt(hex[2] + hex[2], 16),
            };
        }
        if (hex.length === 6 || hex.length === 8) {
            return {
                r: parseInt(hex.slice(0, 2), 16),
                g: parseInt(hex.slice(2, 4), 16),
                b: parseInt(hex.slice(4, 6), 16),
            };
        }
        return fallback;
    }

    const match = value.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)/i);
    if (match) {
        return {
            r: Number(match[1]),
            g: Number(match[2]),
            b: Number(match[3]),
        };
    }

    return fallback;
}

export function rgba(color: Rgb, alpha: number): string {
    const clamped = Math.max(0, Math.min(1, alpha));
    return `rgba(${color.r}, ${color.g}, ${color.b}, ${clamped})`;
}