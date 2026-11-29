import assert from "node:assert/strict";
import { test } from "node:test";
import { homeLinks, withHomeLinks } from "../lib/home-links.ts";

const site = withHomeLinks(
  { fetch: async () => new Response("<html></html>", { headers: { link: "</a.css>; rel=preload" } }) },
  homeLinks({ mcp: true }),
);
const get = (path: string) => site.fetch(new Request(`https://example.com${path}`), {}, {});

test("the API catalog is advertised only when the MCP server exists", () => {
  assert.match(homeLinks({ mcp: true }), /<\/\.well-known\/api-catalog>; rel="api-catalog"/);
  assert.doesNotMatch(homeLinks({ mcp: false }), /api-catalog/);
  assert.match(homeLinks({ mcp: false }), /<\/llms\.txt>; rel="describedby"/);
});

test("the home page gets the links, keeping any it already had", async () => {
  const link = (await get("/")).headers.get("link") ?? "";
  assert.match(link, /rel=preload/);
  assert.match(link, /rel="api-catalog"/);
});

test("other pages are left alone", async () => {
  assert.equal((await get("/blog")).headers.get("link"), "</a.css>; rel=preload");
});
