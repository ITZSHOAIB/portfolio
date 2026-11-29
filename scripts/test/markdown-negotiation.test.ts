import assert from "node:assert/strict";
import { test } from "node:test";
import {
  markdownAssetPath,
  wantsMarkdown,
  withMarkdownNegotiation,
} from "../lib/markdown-negotiation.ts";

const assets = new Map([
  ["/llms.txt", "# Home\n"],
  ["/blog/hello.md", "# Hello\n"],
]);
const env = {
  ASSETS: {
    fetch: async (request: Request) => {
      const body = assets.get(new URL(request.url).pathname);
      return body
        ? new Response(body, { headers: { "content-type": "text/plain" } })
        : new Response("missing", { status: 404 });
    },
  },
};
const site = withMarkdownNegotiation({
  fetch: async () =>
    new Response("<html></html>", { headers: { "content-type": "text/html" } }),
});
const get = (path: string, accept?: string) =>
  site.fetch(
    new Request(`https://example.com${path}`, {
      headers: accept ? { accept } : {},
    }),
    env,
    {},
  );

test("pages with a markdown twin map to it", () => {
  assert.equal(markdownAssetPath("/"), "/llms.txt");
  assert.equal(markdownAssetPath("/blog/hello"), "/blog/hello.md");
  assert.equal(markdownAssetPath("/blog/hello/"), "/blog/hello.md");
  assert.equal(markdownAssetPath("/blog"), null);
  assert.equal(markdownAssetPath("/blog/hello.md"), null);
  assert.equal(markdownAssetPath("/blog/hello/og.png"), null);
  assert.equal(markdownAssetPath("/projects/x"), null);
});

test("only an Accept naming text/markdown asks for markdown", () => {
  assert.ok(wantsMarkdown("text/markdown"));
  assert.ok(wantsMarkdown("text/markdown, text/html;q=0.9"));
  assert.ok(!wantsMarkdown("text/html,*/*"));
  assert.ok(!wantsMarkdown(null));
});

test("an agent asking for markdown gets markdown with a token count", async () => {
  const res = await get("/blog/hello", "text/markdown");
  assert.equal(res.headers.get("content-type"), "text/markdown; charset=utf-8");
  assert.equal(res.headers.get("x-markdown-tokens"), "2");
  assert.match(res.headers.get("vary") ?? "", /Accept/);
  assert.equal(await res.text(), "# Hello\n");
});

test("the home page answers with llms.txt as markdown", async () => {
  const res = await get("/", "text/markdown");
  assert.equal(res.headers.get("content-type"), "text/markdown; charset=utf-8");
  assert.equal(await res.text(), "# Home\n");
});

test("browsers still get HTML, marked as varying by Accept", async () => {
  const res = await get("/blog/hello", "text/html");
  assert.equal(res.headers.get("content-type"), "text/html");
  assert.match(res.headers.get("vary") ?? "", /Accept/);
});

test("a post without a markdown file falls back to HTML", async () => {
  const res = await get("/blog/gone", "text/markdown");
  assert.equal(res.headers.get("content-type"), "text/html");
});
