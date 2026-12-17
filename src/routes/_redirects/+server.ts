import { redirectLines } from "$lib/content/redirects";
import type { RequestHandler } from "./$types";

export const prerender = true;

// Cloudflare Pages reads this file as `_redirects`: "<from> <to> <status>" per line.
// Pages skips it for requests the worker serves, so src/hooks.server.ts applies the same list.
export const GET: RequestHandler = () =>
  new Response(`${redirectLines.join("\n")}\n`, {
    headers: { "content-type": "text/plain; charset=utf-8" },
  });
