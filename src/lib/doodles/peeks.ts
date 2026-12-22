import type { Drawing } from "$lib/content/intro";
import { curve, line, type Pt, type Stroke } from "./ink";

// The introduction's peeks, drawn: what goes in and comes out of an agent, a crowd, and a row
// of linked blocks. Each is WIDE across, in the order a pen would draw it.
export const WIDE = 304;

const pen = (points: Pt[], size = 2.2, accent = false): Stroke => ({ points, size, accent, flat: true });
const ring = (cx: number, cy: number, rx: number, ry = rx, from = -2, n = 34): Pt[] =>
    curve((t) => {
        const a = from + t * Math.PI * 2.08;
        return [cx + Math.cos(a) * rx * (1 + t * 0.03), cy + Math.sin(a) * ry];
    }, n);
// Four strokes whose ends don't quite meet, as when a box is drawn quickly.
const box = (x: number, y: number, w: number, h: number, accent = false): Stroke[] => [
    pen(line([x - 1, y + 1], [x + w + 2, y], 0.8), 2.2, accent),
    pen(line([x + w, y - 1], [x + w - 1, y + h + 1], 0.7), 2.2, accent),
    pen(line([x + w + 1, y + h], [x - 1, y + h + 1], 0.8), 2.2, accent),
    pen(line([x, y + h + 2], [x + 1, y - 1], 0.7), 2.2, accent),
];
const arrow = (a: Pt, b: Pt, bow = 0): Stroke[] => {
    const turn = Math.atan2(b[1] - a[1], b[0] - a[0]);
    const barb = (d: number) => pen(line([b[0] + Math.cos(turn + d) * 7, b[1] + Math.sin(turn + d) * 7], b, 0.3, 6), 2);
    return [pen(line(a, b, bow, 16), 2), barb(2.5), barb(-2.5)];
};

// A page of notes goes to an agent (the site's own cursor), which shares the work out, and a
// finished app comes back.
function agents(): Stroke[] {
    const cursor: Pt[] = [[131, 48], [158, 61], [146, 65], [140, 77], [131, 48]];
    const page = [30, 41, 52, 63, 74].map((y, i) => pen(line([17, y + 9], [i === 4 ? 34 : 47 - (i % 2) * 5, y + 8], 0.8, 10), 1.8));
    return [
        ...box(8, 26, 48, 76),
        ...page,
        ...arrow([64, 64], [96, 64], -3),
        pen(ring(140, 63, 33), 2.6, true),
        ...cursor.slice(1).map((p, i) => pen(line(cursor[i], p, 0.4, 10), 2.8, true)),
        pen(line([167, 44], [185, 30], 1.5, 10), 1.8),
        pen(ring(195, 23, 11, 11, 2.4, 22), 2.2),
        pen(line([167, 84], [185, 98], -1.5, 10), 1.8),
        pen(ring(195, 105, 11, 11, -2.6, 22), 2.2),
        ...arrow([182, 64], [217, 64], -3),
        ...box(226, 28, 70, 72),
        pen(line([228, 43], [295, 42], 0.6), 2),
        ...[234, 241, 248].map((x) => pen(ring(x, 35.5, 1.1, 1.1, 0, 7), 1.8)),
        pen(line([246, 72], [257, 84], 0.5, 9), 3.4, true),
        pen(line([257, 84], [278, 57], -1.5, 14), 3.4, true),
    ];
}

// Rows of people, nearer ones larger; one waves.
function crowd(): Stroke[] {
    const out: Stroke[] = [];
    const person = (x: number, y: number, r: number, accent = false) => {
        out.push(pen(ring(x, y, r, r * 1.08, -1.2, 18), accent ? 2.8 : 2, accent));
        out.push(pen(curve((t) => [x - r * 1.75 + t * r * 3.5, y + r * 2.9 - Math.sin(t * Math.PI) ** 0.6 * r * 1.45], 16), accent ? 2.8 : 2, accent));
    };
    for (let i = 0; i < 9; i++) person(18 + i * 33.5, 14 + (i % 3) * 2, 5.5);
    for (let i = 0; i < 6; i++) person(37 + i * 46, 49 + ((i * 2) % 3) * 2, 7.5);
    for (let i = 0; i < 5; i++) person(34 + i * 59, 91 - (i % 2) * 2, 10.5, i === 3);
    // The wave: an arm out from the shoulder and up to an open hand, with two flicks beside it.
    const elbow: Pt = [240, 104];
    out.push(pen([...line([228, 112], elbow, 1, 7), ...line(elbow, [243, 84], -1.5, 10)], 2.8, true), pen(ring(243.5, 79, 4, 4.5, 1.6, 14), 2.6, true));
    out.push(pen(line([251, 74], [256, 70], 0.4, 6), 2.2, true), pen(line([252, 81], [259, 81], 0.4, 6), 2.2, true));
    return out;
}

// Three blocks on a chain; the last one is checked.
function blocks(): Stroke[] {
    const out: Stroke[] = [];
    const cube = (x: number, y: number, last: boolean) => {
        out.push(...box(x, y, 50, 50, last));
        const back: Pt[] = [[x, y], [x + 15, y - 14], [x + 65, y - 14], [x + 65, y + 36], [x + 50, y + 50]];
        out.push(...back.slice(1).map((p, i) => pen(line(back[i], p, 0.7, 12), 2.2, last)), pen(line([x + 50, y], [x + 65, y - 14], 0.4, 8), 2.2, last));
    };
    const link = (x: number, y: number) => out.push(pen(ring(x, y, 11, 6, -2.6, 24), 2.4), pen(ring(x + 15, y, 11, 6, -2.6, 24), 2.4));
    [8, 119, 230].forEach((x, i) => {
        cube(x, 34 - (i % 2) * 4, i === 2);
        if (i < 2) link(x + 81, 52);
    });
    for (const x of [8, 119]) for (const [k, w] of [[14, 30], [25, 22], [36, 27]]) out.push(pen(line([x + 10, (x === 8 ? 34 : 30) + k], [x + 10 + w, (x === 8 ? 34 : 30) + k - 1], 0.6, 9), 1.8));
    out.push(pen(line([242, 59], [251, 69], 0.5, 9), 3.4, true), pen(line([251, 69], [270, 46], -1.5, 14), 3.4, true));
    return out;
}

export const drawings: Record<Drawing, { strokes: Stroke[]; tall: number }> = {
    agents: { strokes: agents(), tall: 122 },
    crowd: { strokes: crowd(), tall: 126 },
    blocks: { strokes: blocks(), tall: 94 },
};
