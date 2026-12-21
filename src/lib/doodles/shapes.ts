// Drawn things that more than one doodle uses: the balloon, clouds, birds.

import { curve, line, type Pt, type Stroke } from "./ink";

export const arc = (cx: number, cy: number, r: number, a0: number, a1: number) =>
    curve((t) => [cx + r * Math.cos(a0 + (a1 - a0) * t), cy + r * Math.sin(a0 + (a1 - a0) * t)], 16);

// A cloud with its flat base at (x, y): three bumps back over the top.
export const cloud = (x: number, y: number, s: number): Pt[] =>
    [
        ...line([0, 0], [56, 0], 0.6, 10),
        ...arc(48, -7, 8, Math.PI / 2, -Math.PI / 2 - 0.4),
        ...arc(30, -14, 12, -0.2, -Math.PI - 0.1),
        ...arc(9, -7, 8, -0.6, -Math.PI * 1.45),
    ].map(([px, py]) => [x + px * s, y + py * s]);

// A bird: two small wing arcs meeting at the body.
export const bird = (x: number, y: number, s: number): Pt[] => [
    ...curve((t) => [x - 7 * s + 7 * s * t, y - Math.sin(t * Math.PI) * 3.5 * s + t * 1.5 * s], 10),
    ...curve((t) => [x + 7 * s * t, y + 1.5 * s - t * 1.5 * s - Math.sin(t * Math.PI) * 3.5 * s], 10),
];

// The striped hot-air balloon, centred on its envelope at (cx, cy), `s` = scale (1 = the
// panel's). Every stroke is in `group`, so it can move as one.
export function balloon(cx: number, cy: number, s = 1, group = "balloon"): Stroke[] {
    const p = ([x, y]: Pt): Pt => [cx + x * s, cy + y * s];
    const R = 42;
    const neckL: Pt = [-12, 60];
    const neckR: Pt = [12, 60];
    const from = Math.PI * 0.78;
    const to = Math.PI * 2.22;
    const envelope: Pt[] = [
        ...line(neckL, [R * Math.cos(from), R * Math.sin(from)], 3, 10),
        ...curve((t) => {
            const a = from + t * (to - from);
            return [R * Math.cos(a), R * Math.sin(a)];
        }, 60),
        ...line([R * Math.cos(to), R * Math.sin(to)], neckR, 3, 10),
        ...line(neckR, neckL, 0.4, 8),
    ];
    const top: Pt = [0, -R];
    const gore = (bow: number, end: Pt) =>
        curve((t) => [top[0] + (end[0] - top[0]) * t + Math.sin(t * Math.PI) * bow, top[1] + (end[1] - top[1]) * t], 26);
    const bt = 76; // basket top
    const basket: Pt[] = [
        ...line([-10, bt], [10, bt], 0.3, 6),
        ...line([10, bt], [8, bt + 15], 0.2, 5),
        ...line([8, bt + 15], [-8, bt + 15], 0.3, 6),
        ...line([-8, bt + 15], [-10, bt], 0.2, 5),
    ];
    const k = Math.max(0.7, s);
    return [
        { points: envelope.map(p), size: 2.8 * k, group },
        { points: gore(0, [0, neckL[1]]).map(p), size: 2.4 * k, accent: true, group },
        { points: gore(-26, neckL).map(p), size: 2.1 * k, group },
        { points: gore(26, neckR).map(p), size: 2.1 * k, group },
        { points: line(neckL, [-9, bt], 0.2, 6).map(p), size: 1.7 * k, group },
        { points: line(neckR, [9, bt], -0.2, 6).map(p), size: 1.7 * k, group },
        { points: basket.map(p), size: 2.4 * k, group },
        { points: line([-7, bt + 7], [7, bt + 7], 0.3, 6).map(p), size: 1.5 * k, group },
    ];
}

