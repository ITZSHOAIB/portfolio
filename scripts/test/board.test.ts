import assert from "node:assert/strict";
import { test } from "node:test";
import { layOut } from "../../src/lib/content/board.ts";
import { cardId, inspect, parseCard, type Pieces } from "../../src/lib/content/connections.ts";

test("the board fits every section, in order, without overlaps", () => {
  const opts = { gap: 20, label: 28, max: 0.62 };
  for (const room of [{ w: 950, h: 790 }, { w: 370, h: 760 }, { w: 640, h: 290 }, { w: 1300, h: 950 }]) {
    for (const heights of [[1120, 1283, 1354, 773, 951], [600], [300, 4000], [900, 900, 900, 900, 900, 900]]) {
      const { scale, tiles } = layOut(heights.map((h) => ({ w: 900, h })), room, opts);
      assert.ok(scale > 0 && scale <= opts.max);
      assert.equal(tiles.length, heights.length);
      tiles.forEach((t, i) => {
        assert.ok(t.x >= -0.01 && t.x + t.w <= room.w + 0.01 && t.y >= opts.label - 0.01 && t.y + t.h <= room.h + 0.01, "inside");
        const next = tiles[i + 1];
        if (next) assert.ok(next.x >= t.x + t.w || (next.x === t.x && next.y >= t.y + t.h + opts.gap), "after the one before");
      });
    }
  }
});

const pieces: Pieces = {
  work: [
    { name: "Payments API", context: "Acme · beta", description: "", metrics: [{ value: "40+", label: "services" }], stack: ["Go", "Redis"] },
    { name: "Search", context: "Globex", description: "", metrics: [], stack: ["Go"], href: "https://example.com" },
  ],
  experience: [
    { role: "Lead", company: "Globex", period: "2022 - Present", stack: ["go", "Rust"], summary: "", highlights: ["Built the payments api."], links: [] },
    { role: "Engineer", company: "Acme / Initech", period: "2019 - 2022", stack: [], summary: "", highlights: [], links: [] },
  ],
  projects: [{ name: "Tool", description: "", href: "https://github.com/a/tool", language: "Go", topics: [], updated: "2026-01-02" }],
  posts: [1, 2, 3, 4].map((n) => ({ title: `Post ${n}`, slug: `p${n}`, description: "", published: "", tags: [], projects: ["Tool"], aliases: [], readingMinutes: 1 })),
};
const texts = (id: string, label: string) =>
  inspect(parseCard(id)!, pieces)?.rows.find((r) => r.label === label)?.places.map((p) => p.text);

test("the sidebar connects work, roles, projects and posts", () => {
  // The role that mentions it wins over the one whose company matches.
  assert.deepEqual(texts("work:Payments API", "role"), ["Lead"]);
  assert.deepEqual(texts("work:Payments API", "scale"), ["40+ services"]);
  assert.deepEqual(texts("role:Globex", "shipped"), ["Payments API", "Search"]);
  assert.equal(texts("role:Acme / Initech", "shipped"), undefined);
  assert.deepEqual(texts("project:Tool", "written"), ["Post 1", "Post 2", "Post 3", "1 more post"]);
  const { shared } = inspect({ kind: "work", title: "Payments API" }, pieces)!;
  assert.deepEqual(shared.map((s) => [s.tool, s.places.map((p) => p.text)]), [["Go", ["Search", "Globex", "Tool"]]]);
  assert.equal(inspect({ kind: "work", title: "Gone" }, pieces), null);
  assert.equal(parseCard("post:x"), null);
  assert.equal(cardId(parseCard("work:a:b")!), "work:a:b");
});
