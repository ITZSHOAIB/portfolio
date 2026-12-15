// Helpers shared by every illustration page.
// - frame, corners, note, arrow: the drawing layer (see DESIGN.md).
// - Timeline helpers for animated figures: the page sets window.FIGURE.duration
//   and window.render(t), and render.mjs steps t frame by frame.

function rng(seed) {
  let s = seed >>> 0;
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
}

// Arrow path with a chevron head at the end. pts: [[x,y],...], drawn as a smooth curve.
export function arrow(svg, pts, { head = true, both = false, dash = false, color, cls, size = 12 } = {}) {
  const NS = "http://www.w3.org/2000/svg";
  const p = document.createElementNS(NS, "path");
  let d = `M${pts[0][0]} ${pts[0][1]}`;
  if (pts.length === 2) d += `L${pts[1][0]} ${pts[1][1]}`;
  else if (pts.length === 3) d += `Q${pts[1][0]} ${pts[1][1]} ${pts[2][0]} ${pts[2][1]}`;
  else d += `C${pts[1][0]} ${pts[1][1]} ${pts[2][0]} ${pts[2][1]} ${pts[3][0]} ${pts[3][1]}`;
  p.setAttribute("d", d);
  if (dash) p.setAttribute("stroke-dasharray", "2 6");
  if (cls) p.setAttribute("class", cls);
  if (color) p.style.stroke = color;
  svg.appendChild(p);
  const heads = [];
  const chev = (tip, from) => {
    const a = Math.atan2(tip[1] - from[1], tip[0] - from[0]);
    const L = size, s = 0.55;
    const h = document.createElementNS(NS, "path");
    h.setAttribute("d", `M${tip[0] - L * Math.cos(a - s)} ${tip[1] - L * Math.sin(a - s)}L${tip[0]} ${tip[1]}L${tip[0] - L * Math.cos(a + s)} ${tip[1] - L * Math.sin(a + s)}`);
    if (color) h.style.stroke = color;
    if (cls) h.setAttribute("class", cls);
    svg.appendChild(h);
    heads.push(h);
  };
  if (head) chev(pts.at(-1), pts.at(-2));
  if (both) chev(pts[0], pts[1]);
  return { path: p, heads };
}

// ---- timeline helpers ----
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const ease = (x) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);
export const easeOut = (x) => 1 - Math.pow(1 - x, 3);
// progress of t through [start, start+dur], eased
export const prog = (t, start, dur, f = ease) => f(clamp((t - start) / dur));
export const lerp = (a, b, x) => a + (b - a) * x;
// Text typed at `cps` characters per second, starting at `start`.
export const typed = (text, t, start, cps = 16) => text.slice(0, Math.max(0, Math.floor(((t - start) / 1000) * cps)));
export const typedEnd = (text, start, cps = 16) => start + (text.length / cps) * 1000;

// Cursor path: keys = [[time, x, y], ...]. Holds between keys, eases while moving.
export function cursorAt(keys, t) {
  if (t <= keys[0][0]) return [keys[0][1], keys[0][2]];
  for (let i = 1; i < keys.length; i++) {
    if (t <= keys[i][0]) {
      const [t0, x0, y0] = keys[i - 1];
      const [t1, x1, y1] = keys[i];
      const k = ease((t - t0) / (t1 - t0));
      return [lerp(x0, x1, k), lerp(y0, y1, k)];
    }
  }
  const l = keys.at(-1);
  return [l[1], l[2]];
}

export const CURSOR_SVG = `<svg class="cursor" viewBox="0 0 18 24"><path d="M2 2 L2 19 L6.6 14.8 L9.6 21.6 L12.4 20.4 L9.5 13.7 L15.6 13.6 Z" fill="#111" stroke="#fff" stroke-width="1.6" stroke-linejoin="round"/></svg>`;

// Pressed look for a click at time `at`.
export const pressed = (t, at) => (t >= at && t < at + 160 ? 0.92 : 1);

// When a page is opened by hand (not by render.mjs), play it in a loop.
export function autoplay() {
  if (new URLSearchParams(location.search).has("still")) return;
  if (navigator.webdriver) return;
  const t0 = performance.now();
  const loop = (now) => {
    window.render((now - t0) % window.FIGURE.duration);
    requestAnimationFrame(loop);
  };
  requestAnimationFrame(loop);
}

// The covers' frame: inset rules with crosshairs where they cross, plus a sparse dot field.
export function frame(host, { inset = 18, seed = 11, dots = 70 } = {}) {
  const { width: W, height: H } = host.getBoundingClientRect();
  const r = rng(seed);
  const x0 = inset, y0 = inset, x1 = W - inset, y1 = H - inset;
  let s = `<line x1="0" y1="${y0}" x2="${W}" y2="${y0}"/><line x1="0" y1="${y1}" x2="${W}" y2="${y1}"/>`;
  s += `<line x1="${x0}" y1="0" x2="${x0}" y2="${H}"/><line x1="${x1}" y1="0" x2="${x1}" y2="${H}"/>`;
  for (const [x, y] of [[x0, y0], [x1, y0], [x0, y1], [x1, y1]]) s += `<path class="x" d="M${x - 5} ${y}H${x + 5}M${x} ${y - 5}V${y + 5}"/>`;
  for (let i = 0; i < dots; i++) s += `<circle cx="${(x0 + r() * (x1 - x0)).toFixed(1)}" cy="${(y0 + r() * (y1 - y0)).toFixed(1)}" r="${(0.6 + r() * 0.6).toFixed(2)}"/>`;
  const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  svg.setAttribute("class", "frame-rules");
  svg.setAttribute("viewBox", `0 0 ${W} ${H}`);
  svg.innerHTML = s.replaceAll('<path class="x"', '<path class="x" fill="none" stroke="currentColor"');
  host.prepend(svg);
}

// Crosshair marks on the corners of an element (for blocks).
export function corners(host, el, size = 5) {
  const a = el.getBoundingClientRect(), f = host.getBoundingClientRect();
  const pts = [[a.left, a.top], [a.right, a.top], [a.left, a.bottom], [a.right, a.bottom]].map(([x, y]) => [x - f.left, y - f.top]);
  const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  svg.setAttribute("class", "frame-rules");
  svg.style.zIndex = 5;
  svg.innerHTML = pts.map(([x, y]) => `<path class="x" fill="none" d="M${x - size} ${y}H${x + size}M${x} ${y - size}V${y + size}"/>`).join("");
  host.appendChild(svg);
}

// An annotation: a dot on the thing, a thin leader line, a mono label at the end.
// side: which side of the end point the label sits on.
export function note(host, svg, [ax, ay], [bx, by], html, { side = "right", hot = false } = {}) {
  const NS = "http://www.w3.org/2000/svg";
  const p = document.createElementNS(NS, "path");
  p.setAttribute("d", `M${ax} ${ay}L${bx} ${by}`);
  p.setAttribute("class", "lead");
  if (hot) p.style.stroke = "var(--accent)";
  svg.appendChild(p);
  const c = document.createElementNS(NS, "circle");
  c.setAttribute("cx", ax); c.setAttribute("cy", ay); c.setAttribute("r", 2.2);
  c.setAttribute("class", "lead");
  if (hot) c.style.fill = "var(--accent)";
  svg.appendChild(c);
  const d = document.createElement("div");
  d.className = "note";
  d.innerHTML = hot ? `<b>${html}</b>` : html;
  host.appendChild(d);
  const w = d.offsetWidth, h = d.offsetHeight;
  const pos = { right: [bx + 6, by - h / 2], left: [bx - 6 - w, by - h / 2], top: [bx - w / 2, by - h - 4], bottom: [bx - w / 2, by + 4] }[side];
  d.style.left = `${pos[0]}px`;
  d.style.top = `${pos[1]}px`;
  return d;
}
