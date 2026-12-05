// "Your subagent is a tool call", drawn as a Swiss army knife. The knife is the main
// agent; its tools fold out of it. A blade (read_file) and a magnifier (search_tickets)
// fold out the back, and on a hinged arm swung to the front stands a worker in a hard
// hat (delegate_plumber): a whole agent, folded into the knife as one more tool.
import { C, box, isoAt, lead, plus, shadow, svg, topText } from "../kit/draw.mjs";

// Drawn at 1.2x the kit's unit so the knife fills the frame.
const K = 1.2, base = isoAt(0, 0);
const iso = (x, y, z = 0) => { const [X, Y] = base(x, y, z); return [+(104 + K * X).toFixed(1), +(160 + K * Y).toFixed(1)]; };
const HAT = "#fde68a";
const dark = { top: C.dark, left: C.ink, right: C.ink, line: C.accent, sw: 1.5, halftone: "adots" };
const f = (n) => +n.toFixed(1);
const path = (pts) => `M${pts.map((p) => p.map(f).join(" ")).join("L")}Z`;

// A flat part of any convex outline (board points), extruded from z to z + h. Only the
// sides facing the viewer are drawn; the ones facing +x get the halftone.
function prism(pts, z, h, o = {}) {
  const line = `stroke="${o.line ?? C.ink}" stroke-width="${o.sw ?? 2}" stroke-linejoin="round"`;
  const cx = pts.reduce((a, p) => a + p[0], 0) / pts.length, cy = pts.reduce((a, p) => a + p[1], 0) / pts.length;
  let out = "";
  pts.forEach((a, i) => {
    const b = pts[(i + 1) % pts.length];
    let nx = b[1] - a[1], ny = a[0] - b[0];
    if (nx * ((a[0] + b[0]) / 2 - cx) + ny * ((a[1] + b[1]) / 2 - cy) < 0) [nx, ny] = [-nx, -ny];
    if (nx + ny <= 0) return;
    const face = [iso(a[0], a[1], z + h), iso(b[0], b[1], z + h), iso(b[0], b[1], z), iso(a[0], a[1], z)];
    const right = nx > ny;
    out += `<path d="${path(face)}" fill="${right ? o.right ?? C.face : o.left ?? C.face}" ${line}/>`;
    if (right && o.halftone !== false) out += `<path d="${path(face)}" fill="url(#${o.halftone ?? "dots"})"/>`;
  });
  return out + `<path d="${path(pts.map(([x, y]) => iso(x, y, z + h)))}" fill="${o.top ?? C.top}" ${line}/>`;
}
// A tool outline in its own frame (u along the arm from the pivot, v across), swung to `deg`.
const swing = (pivot, deg, pts) => {
  const a = (deg * Math.PI) / 180, c = Math.cos(a), s = Math.sin(a);
  return pts.map(([u, v]) => [pivot[0] + u * c - v * s, pivot[1] + u * s + v * c]);
};
const circle = (cx, cy, r, n = 28) => Array.from({ length: n }, (_, i) => [cx + r * Math.cos((i / n) * 2 * Math.PI), cy + r * Math.sin((i / n) * 2 * Math.PI)]);

let s = shadow(300, 410, 250, 24);

// The knife body: a stadium, 250 long and 64 wide.
const L = 250, R = 32;
const body = [
  ...Array.from({ length: 13 }, (_, i) => { const a = -Math.PI / 2 + (i / 12) * Math.PI; return [L - R + R * Math.cos(a), R + R * Math.sin(a)]; }),
  ...Array.from({ length: 13 }, (_, i) => { const a = Math.PI / 2 + (i / 12) * Math.PI; return [R + R * Math.cos(a), R + R * Math.sin(a)]; }),
];

// Tools behind the body first: the blade off the right end, the magnifier off the left.
const blade = swing([L - 22, 22], -38, [[0, -10], [126, -10], [160, -2], [124, 10], [0, 10]]);
s += prism(blade, 18, 4, { sw: 1.6 });
const lensPivot = [22, 24], lensAt = swing(lensPivot, 212, [[96, 0]])[0];
s += prism(swing(lensPivot, 212, [[0, -7], [74, -7], [74, 7], [0, 7]]), 12, 5, { sw: 1.6 });
s += prism(circle(...lensAt, 27), 12, 6, { sw: 1.8 });
{
  const glass = circle(...lensAt, 18).map(([x, y]) => iso(x, y, 18));
  s += `<path d="${path(glass)}" fill="#cfe2db" stroke="${C.ink}" stroke-width="1.6"/>`;
  const [gx, gy] = iso(lensAt[0] - 6, lensAt[1] - 6, 18);
  s += `<path d="M${f(gx - 8)} ${f(gy + 1)}q6-6 14-4" fill="none" stroke="${C.top}" stroke-width="2.5" stroke-linecap="round"/>`;
}

s += prism(body, 0, 30, dark);
s += topText(iso, 50, 38, 30, "main agent", `fill="${C.accent}" font-size="${15 / K}" transform-origin="0 0"`).replace("<text transform=\"matrix(.866 .5 -.866 .5", `<text transform="matrix(${.866 * K} ${.5 * K} ${-.866 * K} ${.5 * K}`);
{
  // the cross on the scale
  const [px, py] = [196, 30];
  const bar = (w, d) => [[px - w, py - d], [px + w, py - d], [px + w, py + d], [px - w, py + d]].map(([x, y]) => iso(x, y, 30));
  s += `<path d="${path(bar(10, 3.5))}${path(bar(3.5, 10))}" fill="${C.accent}"/>`;
}

// The hinged arm swung out to the front, its platform, and the worker standing on it.
const armPivot = [196, 64], deg = 72;
s += prism(swing(armPivot, deg, [[0, -9], [112, -9], [112, 9], [0, 9]]), 12, 5, { sw: 1.6 });
const [wx, wy] = swing(armPivot, deg, [[126, 0]])[0];
s += prism(circle(wx, wy, 22), 12, 5, { sw: 1.8 });
s += box(iso, wx - 14, wy - 14, 17, 28, 28, 46, dark);
{
  const [hx, hy] = iso(wx, wy, 17 + 46 + 13);
  s += `<circle cx="${hx}" cy="${hy}" r="${f(13 * K)}" fill="${C.top}" stroke="${C.ink}" stroke-width="2"/>`;
  s += `<path d="M${f(hx - 14 * K)} ${f(hy - 2)}a${f(14 * K)} ${f(13 * K)} 0 0 1 ${f(28 * K)} 0z" fill="${HAT}" stroke="${C.ink}" stroke-width="2" stroke-linejoin="round"/>`;
  s += `<rect x="${f(hx - 18 * K)}" y="${f(hy - 3)}" width="${f(36 * K)}" height="5" fill="${HAT}" stroke="${C.ink}" stroke-width="1.6"/>`;
}

// Labels, each with a leader to its tool.
const label = (x, y, text, color, to) =>
  `<text x="${x}" y="${y}" fill="${color}" font-size="13">${text}</text>` + lead([[x + text.length * 3.9, y + 6], to], color === C.muted ? C.muted : color);
const bladeTip = iso(...swing([L - 22, 22], -38, [[120, 0]])[0], 22);
s += label(420, 120, "read_file", C.muted, [bladeTip[0], bladeTip[1] - 4]);
s += label(8, 40, "search_tickets", C.muted, iso(lensAt[0] - 10, lensAt[1] - 22, 18));
const [hx, hy] = iso(wx, wy, 17 + 46 + 13);
s += `<text x="8" y="436" fill="${C.accent}" font-size="14" font-weight="600">delegate_plumber</text>`;
s += `<text x="8" y="455" fill="${C.muted}" font-size="11.5">a whole agent, one tool</text>`;
s += lead([[60, 420], [60, 390], [hx - 24, hy + 24]], C.accent);

s += plus(548, 30) + plus(548, 460);
export default svg(s);
