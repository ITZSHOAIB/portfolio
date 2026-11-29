import { site } from "$content/site";

export const prerender = true;

export const GET = () => {
  const body = [
    "# Content Signals (https://contentsignals.org/):",
    "# search   - index and show links or snippets in search results",
    "# ai-input - use as input to AI answers, e.g. retrieval or grounding",
    "# ai-train - train or fine-tune AI models",
    "User-agent: *",
    "Content-Signal: search=yes, ai-input=yes, ai-train=yes",
    "Allow: /",
    "",
    `Sitemap: ${site.url}/sitemap.xml`,
    "",
  ].join("\n");

  return new Response(body, {
    headers: {
      "content-type": "text/plain; charset=utf-8",
    },
  });
};
