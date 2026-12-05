// "Your subagent is a tool call", drawn as an open toolbox. The lid lists what the
// main agent was given, as in agent.md. Two compartments hold ordinary tools; the other
// two hold workers in hard hats: delegate_plumber and delegate_painter sit in the same
// box as read_file, because to the main agent a subagent is one more tool.
import { C, box, isoAt, leftText, plus, poly, shadow, svg } from "../kit/draw.mjs";

const W = 380, D = 130, WALL = 8, BACK = 70, LIP = 30;
const iso = isoAt(160, 186);
const HAT = "#fde68a";
const dark = { top: C.dark, left: C.ink, right: C.ink, line: C.accent, sw: 1.5, halftone: "adots" };
let s = shadow(270, 440, 250, 22);

// The lid, hinged at the back rim and leaning back, with agent.md written inside it.
{
  const up = [0, -34, 104];
  const at = (x, t) => iso(x + up[0] * t, up[1] * t, BACK + up[2] * t);
  s += poly([at(0, 0), at(W, 0), at(W, 1), at(0, 1)], `fill="${C.face}" stroke="${C.ink}" stroke-width="2" stroke-linejoin="round"`);
  // Text on the lid's plane: along +x, and down the lid.
  const [ux, uy] = [iso(0, up[1], up[2])[0] - iso(0, 0, 0)[0], iso(0, up[1], up[2])[1] - iso(0, 0, 0)[1]];
  const len = Math.hypot(ux, uy), dx = -ux / len, dy = -uy / len;
  const line = (x, t, str, fill, size = 11) => {
    const [X, Y] = at(x, t);
    return `<text transform="matrix(.866 .5 ${dx.toFixed(3)} ${dy.toFixed(3)} ${X} ${Y})" fill="${fill}" font-size="${size}">${str}</text>`;
  };
  s += line(18, 0.86, "agent.md", "#75867e", 10.5);
  s += line(18, 0.64, "tools: [read_file, search_tickets]", C.ink);
  s += line(18, 0.42, `agents: [<tspan fill="${C.green}">plumber</tspan>, <tspan fill="${C.green}">painter</tspan>]`, C.ink);
}

// The box: floor, back wall, left wall; then each compartment and its divider; then the
// right wall and the low front lip that carries the labels.
s += box(iso, 0, 0, -8, W, D, 8);
s += box(iso, 0, 0, 0, W, WALL, BACK);
s += box(iso, 0, WALL, 0, WALL, D - WALL, BACK - 10);

const CW = (W - 2 * WALL) / 4;
const slots = [
  { name: "read_file", kind: "pages" },
  { name: "search_tickets", kind: "lens" },
  { name: "delegate_plumber", kind: "worker" },
  { name: "delegate_painter", kind: "worker" },
];

function worker(cx, cy) {
  let o = box(iso, cx - 16, cy - 16, 0, 32, 32, 50, dark);
  const [hx, hy] = iso(cx, cy, 66);
  o += `<circle cx="${hx}" cy="${hy}" r="12" fill="${C.top}" stroke="${C.ink}" stroke-width="2"/>`;
  o += `<path d="M${hx - 13} ${hy - 2}a13 12 0 0 1 26 0z" fill="${HAT}" stroke="${C.ink}" stroke-width="2" stroke-linejoin="round"/>`;
  o += `<rect x="${hx - 17}" y="${hy - 3}" width="34" height="4" fill="${HAT}" stroke="${C.ink}" stroke-width="1.6"/>`;
  return o;
}

slots.forEach((slot, i) => {
  const x0 = WALL + i * CW, cx = x0 + CW / 2, cy = WALL + (D - WALL) / 2;
  if (slot.kind === "pages") {
    for (let k = 0; k < 5; k++) s += box(iso, cx - 22 + k, cy - 26 - k, k * 8, 40, 46, 7, { sw: 1.5 });
  } else if (slot.kind === "lens") {
    s += box(iso, cx - 20, cy - 22, 0, 40, 44, 34, { sw: 1.5 });
    const [lx, ly] = iso(cx, cy, 34);
    s += `<ellipse cx="${lx - 2}" cy="${ly}" rx="11" ry="6.5" fill="none" stroke="${C.ink}" stroke-width="2.5"/>` +
      `<path d="M${lx + 7} ${ly + 4}l9 5" stroke="${C.ink}" stroke-width="3.5" stroke-linecap="round"/>`;
  } else {
    s += worker(cx, cy);
  }
  if (i < 3) s += box(iso, x0 + CW - 2, WALL, 0, 4, D - WALL, BACK - 24, { sw: 1.5, halftone: false });
});

s += box(iso, W - WALL, WALL, 0, WALL, D - WALL, BACK - 10);
s += box(iso, WALL, D - WALL, 0, W - 2 * WALL, WALL, LIP);
slots.forEach((slot, i) => {
  const x0 = WALL + i * CW;
  const del = slot.kind === "worker";
  const [a, b] = del ? ["delegate_", slot.name.slice(9)] : [slot.name, ""];
  const attrs = `fill="${del ? C.green : "#50685b"}" font-size="${del ? 10 : 9}"`;
  s += leftText(iso, x0 + (del ? 12 : 5), D, b ? 18 : 11, a, attrs);
  if (b) s += leftText(iso, x0 + 12, D, 6, b, `${attrs} font-weight="600"`);
});

s += plus(548, 40) + plus(22, 40);
export default svg(s);
