// Shared by the pictures of "Designing Documentation Sites in the Age of AI Agents": the colours, the
// agent (after the face on Plico's page: a rounded square and two eyes) and the timeline helpers.
const K = { mint: "#7fe0c0", deep: "#0c2a22", paper: "#fffdf6", hot: "#ee3a1f", shade: "#c42a12", peach: "#ffc9b3", green: "#0e7a50" };
const clamp = (v) => Math.max(0, Math.min(1, v));
const prog = (t, a, d) => clamp((t - a) / d);
const ease = (v) => (v < 0.5 ? 4 * v * v * v : 1 - Math.pow(-2 * v + 2, 3) / 2);
const lerp = (a, b, k) => a + (b - a) * k;
const text = (weight, track) => (x, y, size, fill, words, anchor = "start") =>
  `<text x="${x}" y="${y}" font-size="${size}" font-weight="${weight}" letter-spacing="${(size * track).toFixed(2)}" fill="${fill}" text-anchor="${anchor}">${words}</text>`;
const big = text(800, -0.035);
const small = text(600, -0.01);

// x, y: the middle of the face. z: its size. look: how far the eyes have moved. mood: open, happy or wide.
function face({ x, y, z, c = K.deep, e = "#fff", look = [0, 0], mood = "open", rot = 0, lid = 1 }) {
  const w = z * 0.1, h = z * 0.23 * lid, gap = z * 0.19;
  const eye = (side) => {
    const ex = side * gap + look[0], ey = look[1];
    if (mood === "happy") return `<path d="M${ex - w} ${ey + z * 0.04}q${w} ${-z * 0.13} ${w * 2} 0" fill="none" stroke="${e}" stroke-width="${z * 0.055}" stroke-linecap="round"/>`;
    if (mood === "wide") return `<circle cx="${ex}" cy="${ey}" r="${z * 0.105}" fill="${e}"/>`;
    return `<rect x="${ex - w / 2}" y="${ey - h / 2}" width="${w}" height="${h}" rx="${w / 2}" fill="${e}"/>`;
  };
  return `<g transform="translate(${x} ${y}) rotate(${rot})"><rect x="${-z / 2}" y="${-z / 2}" width="${z}" height="${z}" rx="${z * 0.29}" fill="${c}"/>${eye(-1)}${eye(1)}</g>`;
}
// The same agent on legs; x, y is the ground under it. step: the phase of its walk, or null to stand.
function walker({ x, y, z, c = K.deep, step = null, ...rest }) {
  const swing = step === null ? 0 : Math.sin(step) * 26, leg = z * 0.24;
  const legs = [-1, 1].map((s) => `<g transform="translate(${x + s * z * 0.2} ${y - leg - 4}) rotate(${s * swing})"><path d="M0 0V${leg - z * 0.03}h${z * 0.09}" fill="none" stroke="${c}" stroke-width="${z * 0.13}" stroke-linecap="round" stroke-linejoin="round"/></g>`).join("");
  return legs + face({ x, y: y - leg - z / 2 + (step === null ? 0 : Math.abs(Math.cos(step)) * -3), z, c, ...rest });
}
// Draws a page: sets window.FIGURE and render(t), and plays it when opened by hand.
function figure(options, draw) {
  const { width, height, duration } = options;
  window.FIGURE = options;
  const fig = document.getElementById("fig");
  fig.style.cssText = `width:${width}px;height:${height}px;overflow:hidden`;
  window.render = (t) => { fig.innerHTML = `<svg width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" style="display:block;font-family:Inter,system-ui,sans-serif">${draw(duration ? ((t % duration) + duration) % duration : 0)}</svg>`; };
  window.render(options.still ?? 0);
  if (duration && !navigator.webdriver) { const loop = (now) => { window.render(now); requestAnimationFrame(loop); }; requestAnimationFrame(loop); }
}
