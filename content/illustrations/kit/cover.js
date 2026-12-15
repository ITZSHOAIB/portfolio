// Helpers for the colourful covers (kit/cover.css).

// White contour lines on the paper: nested wavy loops around a few centres, seeded so every
// render is the same. Put the centres in corners, away from the title.
export function contours(svg, { seed = 7, centres = [[90, 620], [1180, 20]], rings = 8, gap = 74 } = {}) {
  let s = seed;
  const r = () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646;
  let d = "";
  for (const [cx, cy] of centres) {
    const p = [r() * 6, r() * 6, r() * 6];
    for (let k = 1; k <= rings; k++) {
      const base = k * gap;
      const pts = [];
      for (let i = 0; i <= 140; i++) {
        const a = (i / 140) * Math.PI * 2;
        const rr = base * (1 + 0.12 * Math.sin(2 * a + p[0] + k * 0.15) + 0.05 * Math.sin(3 * a + p[1]) + 0.03 * Math.sin(5 * a + p[2]));
        pts.push(`${(cx + Math.cos(a) * rr * 1.3).toFixed(1)} ${(cy + Math.sin(a) * rr).toFixed(1)}`);
      }
      d += `M${pts.join("L")}Z`;
    }
  }
  svg.setAttribute("viewBox", "0 0 1200 630");
  svg.innerHTML = `<path d="${d}" fill="none" stroke="rgba(255,255,255,.55)" stroke-width="3.2"/>`;
}

// Overshoot easing for a card settling into place.
export const back = (v) => { const c = 1.5; return 1 + (c + 1) * Math.pow(v - 1, 3) + c * Math.pow(v - 1, 2); };
