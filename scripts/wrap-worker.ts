// Runs after `vite build`: moves the SvelteKit worker out of the published
// folder and puts a `_worker.js` in its place that adds markdown negotiation
// (scripts/lib/markdown-negotiation.ts), and routes the pages it covers through
// the worker, plus Link headers on the home page (scripts/lib/home-links.ts).
// Cloudflare Pages bundles the imports.
import { existsSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { site } from "../content/site.ts";
import { homeLinks } from "./lib/home-links.ts";
import { markdownAssetPath } from "./lib/markdown-negotiation.ts";

const out = ".svelte-kit/cloudflare";
const tmp = ".svelte-kit/cloudflare-tmp";
const worker = join(out, "_worker.js");
const moved = join(tmp, "sveltekit-worker.js");
const marker = "// wrapped for markdown negotiation";

const fail = (message: string) => {
  console.error(`wrap-worker: ${message}`);
  process.exit(1);
};

if (!existsSync(worker)) fail(`${worker} not found; did the Cloudflare adapter change?`);
const source = readFileSync(worker, "utf8");
if (source.startsWith(marker)) fail(`${worker} is already wrapped; run vite build first`);
if (!/export\s*\{[^}]*\bas default\b|export default/.test(source)) {
  fail(`${worker} has no default export; did the Cloudflare adapter change?`);
}

// cloudflare-tmp sits next to cloudflare, so the worker's ../ imports still resolve,
// and nothing in it is published as a static file.
renameSync(worker, moved);
writeFileSync(
  worker,
  `${marker}
import worker from "../cloudflare-tmp/sveltekit-worker.js";
import { withMarkdownNegotiation } from "../../scripts/lib/markdown-negotiation.ts";
import { withHomeLinks } from "../../scripts/lib/home-links.ts";

export default withHomeLinks(
  withMarkdownNegotiation(worker),
  ${JSON.stringify(homeLinks(site.features))},
);
`,
);
// The adapter excludes prerendered pages from the worker, so Pages would serve
// them without asking it. Send the pages that have a markdown twin through it.
const routesFile = join(out, "_routes.json");
const routes = JSON.parse(readFileSync(routesFile, "utf8")) as { exclude: string[] };
routes.exclude = routes.exclude.filter((path) => markdownAssetPath(path) === null);
writeFileSync(routesFile, `${JSON.stringify(routes, null, "\t")}\n`);

console.log("wrap-worker: added markdown negotiation to _worker.js");
