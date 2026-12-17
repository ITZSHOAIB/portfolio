// Usage: node content/illustrations/kit/render.mjs content/illustrations/<post> [figure ...]
// Renders each <figure>.html in the folder to content/public/images/blog/<post>/<figure>.webp.
//
// A page sets window.FIGURE = { width, height, scale?, duration?, fps?, quality?, outWidth?, still?, video? }
// video: true writes an H.264 <name>.mp4 instead of an animated WebP. Use it for constant motion
// (a rail, a scroll): WebP re-encodes every changed pixel each frame, video moves them.
// in CSS pixels, and is drawn light: the blog shows one set of assets in every theme.
// With a duration it is animated: render.mjs calls window.render(t) for every frame and encodes
// an animated WebP; `still` (ms) is the frame saved as <figure>.still.webp for reduced motion.
// The stills it wrote are recorded in content/illustrations/variants.json, which the site reads
// to serve a still to readers who prefer reduced motion.
//
// Needs playwright-core (not a dependency of the site: point PLAYWRIGHT_CORE at a folder where it
// is installed, e.g. `npm i --prefix /tmp/pw playwright-core`), Microsoft Edge (CHANNEL=chrome for
// Chrome), ffmpeg built with libwebp, and a network connection for Google Fonts.
// OUT_DIR=<folder> writes somewhere else and leaves variants.json alone (for the specimen).
import { execFileSync } from "node:child_process";
import { createReadStream, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import { createServer } from "node:http";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import { basename, dirname, extname, join, relative, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const root = resolve(here, "../../.."); // repo root, so pages can reach node_modules
const dir = resolve(process.argv[2] ?? "");
if (!process.argv[2] || !existsSync(dir)) throw new Error("Usage: node content/illustrations/kit/render.mjs content/illustrations/<post> [figure ...]");
const post = basename(dir);
const only = process.argv.slice(3);
const pages = readdirSync(dir)
  .filter((f) => f.endsWith(".html"))
  .map((f) => f.slice(0, -5))
  .filter((f) => !only.length || only.includes(f));

const req = createRequire(join(process.env.PLAYWRIGHT_CORE ?? root, "noop.js"));
const { chromium } = req("playwright-core");

const types = { ".html": "text/html", ".css": "text/css", ".js": "text/javascript", ".mjs": "text/javascript", ".woff2": "font/woff2", ".svg": "image/svg+xml", ".png": "image/png", ".webp": "image/webp", ".jpg": "image/jpeg" };
const server = createServer((q, s) => {
  const p = join(root, decodeURIComponent(new URL(q.url, "http://x").pathname));
  if (!p.startsWith(root + sep) || !existsSync(p) || statSync(p).isDirectory()) return s.writeHead(404).end();
  s.writeHead(200, { "content-type": types[extname(p)] ?? "application/octet-stream" });
  createReadStream(p).pipe(s);
});
await new Promise((r) => server.listen(0, "127.0.0.1", r));
const base = `http://127.0.0.1:${server.address().port}/`;

const browser = await chromium.launch({ channel: process.env.CHANNEL ?? "msedge" });
const outDir = process.env.OUT_DIR ? resolve(process.env.OUT_DIR) : resolve(root, "content/public/images/blog", post);
mkdirSync(outDir, { recursive: true });
const variantsFile = join(root, "content/illustrations/variants.json");
const variants = existsSync(variantsFile) ? JSON.parse(readFileSync(variantsFile, "utf8")) : {};

const webp = (png, out) => execFileSync("ffmpeg", ["-loglevel", "error", "-y", "-i", png, "-c:v", "libwebp", "-quality", "86", "-preset", "drawing", out]);
const report = (out) => console.log(`${relative(root, out)}  ${(statSync(out).size / 1024).toFixed(0)} KB`);

for (const name of pages) {
  const url = base + relative(root, join(dir, `${name}.html`)).split(sep).join("/");
  const probe = await browser.newPage();
  await probe.goto(url);
  const fig = await probe.evaluate(() => window.FIGURE);
  await probe.close();
  const scale = fig.scale ?? 2;
  const made = {};

  const page = await browser.newPage({ viewport: { width: fig.width, height: fig.height }, deviceScaleFactor: scale, colorScheme: "light" });
  page.on("pageerror", (e) => console.error(`${name}: ${e.message}`));
  await page.goto(url);
  await page.evaluate(() => document.fonts.ready);
  await page.waitForFunction(() => window.READY !== false);
  const out = join(outDir, `${name}.${fig.video && fig.duration ? "mp4" : "webp"}`);
  const work = join(tmpdir(), `ill-${post}-${name}`);
  rmSync(work, { recursive: true, force: true });
  mkdirSync(work, { recursive: true });

  if (!fig.duration) {
    const png = join(work, "still.png");
    await page.locator("#fig").screenshot({ path: png });
    webp(png, out);
  } else {
    const fps = fig.fps ?? 15;
    const frames = Math.round((fig.duration / 1000) * fps);
    for (let i = 0; i < frames; i++) {
      await page.evaluate((t) => window.render(t), (i * 1000) / fps);
      await page.locator("#fig").screenshot({ path: join(work, `f${String(i).padStart(4, "0")}.png`) });
    }
    const w = fig.outWidth ?? fig.width * scale;
    const input = ["-loglevel", "error", "-y", "-framerate", String(fps), "-i", join(work, "f%04d.png")];
    execFileSync("ffmpeg", fig.video ? [
      ...input, "-vf", `scale=${w}:-2:flags=lanczos,format=yuv420p`,
      "-c:v", "libx264", "-crf", String(fig.crf ?? 26), "-preset", "slow", "-movflags", "+faststart", "-an", out,
    ] : [
      ...input, "-vf", `scale=${w}:-1:flags=lanczos`,
      "-c:v", "libwebp_anim", "-quality", String(fig.quality ?? 85), "-compression_level", "6", "-preset", "drawing", "-loop", "0", out,
    ]);
    if (fig.still !== undefined) {
      await page.evaluate((t) => window.render(t), fig.still);
      const png = join(work, "still.png");
      await page.locator("#fig").screenshot({ path: png });
      const stillOut = join(outDir, `${name}.still.webp`);
      webp(png, stillOut);
      report(stillOut);
      made.still = `/images/blog/${post}/${name}.still.webp`;
    }
  }
  report(out);
  // KEEP_FRAMES=1 leaves the PNG frames in the temp folder, to check them one by one.
  if (process.env.KEEP_FRAMES) console.log(`frames: ${work}`);
  else rmSync(work, { recursive: true, force: true });
  await page.close();

  const key = `/images/blog/${post}/${out.split(/[\\/]/).pop()}`;
  if (key.endsWith(".mp4")) delete variants[`/images/blog/${post}/${name}.webp`];
  if (Object.keys(made).length) variants[key] = made;
  else delete variants[key];
}

if (!process.env.OUT_DIR) {
  const sorted = Object.fromEntries(Object.entries(variants).sort(([a], [b]) => a.localeCompare(b)));
  writeFileSync(variantsFile, JSON.stringify(sorted, null, 2) + "\n");
}
await browser.close();
server.close();
