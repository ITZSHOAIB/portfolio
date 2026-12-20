import { site } from "$content/site";
import { blogEntries } from "$lib/content/blog";
import type { RequestHandler } from "./$types";

export const prerender = true;

// Cloudflare Pages reads this file as `_headers`. Each post's markdown twin
// points search engines at the HTML page, so the two don't compete as duplicates.
// Pages skips it for requests the worker serves; the .md files are static.
export const GET: RequestHandler = () =>
  new Response(
    blogEntries
      .map(
        ({ slug }) =>
          `/blog/${slug}.md\n  Link: <${site.url}/blog/${slug}>; rel="canonical"\n`,
      )
      .join(""),
    { headers: { "content-type": "text/plain; charset=utf-8" } },
  );
