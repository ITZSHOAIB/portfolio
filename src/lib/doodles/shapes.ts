// Drawn shapes for the doodles.

import { curve } from "./ink";

export const arc = (cx: number, cy: number, r: number, a0: number, a1: number) =>
    curve((t) => [cx + r * Math.cos(a0 + (a1 - a0) * t), cy + r * Math.sin(a0 + (a1 - a0) * t)], 16);
