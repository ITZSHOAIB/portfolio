// Hand-drawn strokes: point paths turned into ink outlines by perfect-freehand, plus the
// shapes the doodles are made of. Coordinates are in each doodle's own viewBox units.

import { getStroke } from "perfect-freehand";

export type Pt = [number, number];
export type Stroke = { points: Pt[]; size?: number; accent?: boolean; group?: string };

// perfect-freehand's outline → an SVG path (quadratic curves through the midpoints).
export function inkPath(points: Pt[], size = 2.2, done = true) {
    const outline = getStroke(points, {
        size,
        thinning: 0.55,
        smoothing: 0.6,
        streamline: 0.35,
        simulatePressure: false,
        start: { taper: size * 4 },
        end: { taper: size * 4 },
        last: done,
    });
    if (outline.length < 4) return "";
    const avg = (a: number, b: number) => ((a + b) / 2).toFixed(2);
    let d = `M${outline[0][0].toFixed(2)},${outline[0][1].toFixed(2)} Q`;
    for (let i = 0; i < outline.length; i++) {
        const [x0, y0] = outline[i];
        const [x1, y1] = outline[(i + 1) % outline.length];
        d += `${x0.toFixed(2)},${y0.toFixed(2)} ${avg(x0, x1)},${avg(y0, y1)} `;
    }
    return d + "Z";
}

// A seeded random, so a doodle looks the same on every load until it boils.
export function rng(seed: number) {
    return () => {
        seed = (seed * 16807) % 2147483647;
        return (seed - 1) / 2147483646;
    };
}

// Nudges every point a little, smoothly along the stroke: one frame of a "line boil".
export function jitter(points: Pt[], amount: number, seed: number): Pt[] {
    const r = rng(seed);
    let dx = 0;
    let dy = 0;
    return points.map(([x, y]) => {
        dx = dx * 0.6 + (r() - 0.5) * amount;
        dy = dy * 0.6 + (r() - 0.5) * amount;
        return [x + dx, y + dy];
    });
}

// Samples a parametric curve. Points come closer together near the ends, so the pen
// "slows down" there the way a hand does.
export function curve(fn: (t: number) => Pt, n = 40): Pt[] {
    return Array.from({ length: n + 1 }, (_, i) => {
        const u = i / n;
        return fn(0.5 - Math.cos(u * Math.PI) / 2);
    });
}

export const line = (a: Pt, b: Pt, bow = 0, n = 14): Pt[] =>
    curve((t) => {
        const nx = -(b[1] - a[1]);
        const ny = b[0] - a[0];
        const len = Math.hypot(nx, ny) || 1;
        const k = Math.sin(t * Math.PI) * bow;
        return [a[0] + (b[0] - a[0]) * t + (nx / len) * k, a[1] + (b[1] - a[1]) * t + (ny / len) * k];
    }, n);

// A four-point sparkle (an astroid), drawn as one loop.
export const sparkle = (cx: number, cy: number, r: number): Pt[] =>
    curve((t) => {
        const a = t * Math.PI * 2 + 0.2;
        return [cx + r * Math.cos(a) ** 3, cy + r * Math.sin(a) ** 3];
    }, 48);

// A dashed path along a curve: each dash is its own stroke, as if lifted between dashes.
export function dashes(points: Pt[], dash: number, gap: number): Pt[][] {
    const out: Pt[][] = [];
    let current: Pt[] = [];
    let walked = 0;
    let on = true;
    for (let i = 1; i < points.length; i++) {
        const [x0, y0] = points[i - 1];
        const [x1, y1] = points[i];
        const seg = Math.hypot(x1 - x0, y1 - y0);
        if (on) current.push(points[i - 1]);
        walked += seg;
        if (on && walked >= dash) {
            current.push(points[i]);
            if (current.length > 1) out.push(current);
            current = [];
            walked = 0;
            on = false;
        } else if (!on && walked >= gap) {
            walked = 0;
            on = true;
        }
    }
    if (current.length > 1) out.push(current);
    return out;
}

// Evenly spaced points along a curve, for dashing it.
export function evenly(fn: (t: number) => Pt, n = 400): Pt[] {
    return Array.from({ length: n + 1 }, (_, i) => fn(i / n));
}
