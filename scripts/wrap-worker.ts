// Runs after `vite build`: moves the SvelteKit worker out of the published
// folder and puts a `_worker.js` in its place that adds markdown negotiation
// (scripts/lib/markdown-negotiation.ts). Cloudflare Pages bundles the imports.
import { existsSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import { join } from "node:path";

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

export default withMarkdownNegotiation(worker);
`,
);
console.log("wrap-worker: added markdown negotiation to _worker.js");
