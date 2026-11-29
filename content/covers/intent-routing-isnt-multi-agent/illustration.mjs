// A railway switch for "intent routing isn't a multi-agent architecture".
// Top: the router (dark switch box) sends a message down one of three tracks,
// each ending in a buffer stop; the chosen run (red) stops there for good.
// Bottom: a loop track, where the main agent's station sends work out to two
// subagent stops and it comes back round (green arrows).
import { C, box, isoAt, leftText, plus, shadow, svg } from "../kit/draw.mjs";

const W = 236, D = 172, EDGE = 14;
let s = shadow(292, 452, 250, 20);

// A track along board points: a wide ink stroke with a light core reads as a rail pair,
// with sleepers across it every few units.
function track(iso, pts, o = {}) {
  const screen = pts.map(([x, y]) => iso(x, y, 0));
  const d = `M${screen.map((p) => p.join(" ")).join("L")}`;
  let out = "";
  for (let i = 1; i < pts.length; i += 3) {
    const [x0, y0] = pts[i - 1], [x1, y1] = pts[i];
    const len = Math.hypot(x1 - x0, y1 - y0) || 1, nx = -(y1 - y0) / len * 7, ny = (x1 - x0) / len * 7;
    const a = iso(x1 + nx, y1 + ny, 0), b = iso(x1 - nx, y1 - ny, 0);
    out += `<path d="M${a.join(" ")}L${b.join(" ")}" stroke="${C.grey}" stroke-width="2.5"/>`;
  }
  out += `<path d="${d}" fill="none" stroke="${o.color ?? C.ink}" stroke-width="7" stroke-linejoin="round" stroke-linecap="round"/>`;
  out += `<path d="${d}" fill="none" stroke="${C.top}" stroke-width="2.6" stroke-linejoin="round" stroke-linecap="round"/>`;
  return out;
}
// Points along a quadratic curve in board space.
const curve = (a, c, b, n = 24) => Array.from({ length: n + 1 }, (_, i) => {
  const t = i / n, u = 1 - t;
  return [u * u * a[0] + 2 * u * t * c[0] + t * t * b[0], u * u * a[1] + 2 * u * t * c[1] + t * t * b[1]];
});
// A dashed run along board points, ending in an arrowhead.
function run(iso, pts, color) {
  const sp = pts.map(([x, y]) => iso(x, y, 4));
  const [p, q] = [sp.at(-2), sp.at(-1)];
  const ang = Math.atan2(q[1] - p[1], q[0] - p[0]), h = 9;
  const head = [[q[0] - h * Math.cos(ang - 0.5), q[1] - h * Math.sin(ang - 0.5)], q, [q[0] - h * Math.cos(ang + 0.5), q[1] - h * Math.sin(ang + 0.5)]];
  return `<path d="M${sp.map((p) => p.join(" ")).join("L")}" fill="none" stroke="${color}" stroke-width="3" stroke-dasharray="6 4"/>` +
    `<path d="M${head.map((p) => p.map((n) => +n.toFixed(1)).join(" ")).join("L")}" fill="none" stroke="${color}" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/>`;
}
const caption = (x, y, title, line, color) =>
  `<text x="${x}" y="${y}" fill="${C.muted}" font-size="11" letter-spacing="1">${title}</text>` +
  `<text x="${x}" y="${y + 19}" fill="${color}" font-size="12.5">${line}</text>`;
const dark = { top: C.dark, left: C.ink, right: C.ink, line: C.accent, sw: 1.5, halftone: "adots" };

// --- One-way router -------------------------------------------------------
{
  const iso = isoAt(196, 64);
  s += box(iso, 0, 0, -EDGE, W, D, EDGE);
  s += leftText(iso, 10, D, -EDGE + 4.5, "router", `fill="${C.ink}" font-size="9"`);
  const from = [62, 86], ends = [[206, 24], [206, 86], [206, 148]];
  const routes = ends.map((e) => curve(from, [from[0] + 60, e[1]], e));
  routes.forEach((r, i) => (s += track(iso, r, { color: i === 1 ? C.red : C.ink })));
  // the router: the dark switch box at the fork
  s += box(iso, 16, 68, 0, 38, 36, 34, dark);
  // buffer stops at the end of every track, back to front
  ends.forEach(([x, y], i) => (s += box(iso, x, y - 12, 0, 18, 24, 18, i === 1 ? { top: C.red, left: C.face, right: C.face } : {})));
  s += run(iso, curve([66, 86], [140, 86], [196, 86]), C.redOnDark);
}
s += caption(4, 46, "ONE-WAY ROUTER", "1 guess · dead ends", C.redOnDark);

// --- Loop -----------------------------------------------------------------
{
  const iso = isoAt(352, 252);
  s += box(iso, 0, 0, -EDGE, W, D, EDGE);
  s += leftText(iso, 10, D, -EDGE + 4.5, "loop", `fill="${C.ink}" font-size="9"`);
  const cx = 118, cy = 86, rx = 88, ry = 62;
  const at = (a) => [cx + rx * Math.cos(a), cy + ry * Math.sin(a)];
  const ring = Array.from({ length: 61 }, (_, i) => at((i / 60) * Math.PI * 2));
  s += track(iso, ring);
  // returning runs along the loop, out from main and back again
  const arc = (a0, a1) => Array.from({ length: 17 }, (_, i) => at(a0 + ((a1 - a0) * i) / 16));
  s += run(iso, arc(Math.PI * 1.1, Math.PI * 1.75), C.green);
  s += run(iso, arc(Math.PI * 0.25, Math.PI * 0.9), C.green);
  // subagent stops (back first), then the main agent's station at the front-left of the loop
  const stop = (a) => { const [x, y] = at(a); return box(iso, x - 11, y - 11, 0, 22, 22, 18); };
  s += stop(Math.PI * 1.85) + stop(Math.PI * 0.15);
  const [mx, my] = at(Math.PI);
  s += box(iso, mx - 18, my - 18, 0, 36, 36, 32, dark);
}
s += caption(4, 300, "LOOP", "control comes back", C.accent);

s += plus(548, 40) + plus(22, 440);
export default svg(s);
