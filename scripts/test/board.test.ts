import assert from "node:assert/strict";
import { test } from "node:test";
import { layOut } from "../../src/lib/content/board.ts";
import { preview, type Pieces } from "../../src/lib/content/connections.ts";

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
        if (next) assert.ok(next.x >= t.x + t.w || next.y >= t.y + t.h + opts.gap, "after the one before");
        for (const o of tiles.slice(i + 1)) assert.ok(t.x + t.w <= o.x + 0.01 || o.x + o.w <= t.x + 0.01 || t.y + t.h <= o.y + 0.01 || o.y + o.h <= t.y + 0.01, "apart");
      });
    }
  }
});

test("columns of two on a wide screen, split otherwise where that would be tiny", () => {
  const opts = { gap: 24, label: 28, max: 0.62 };
  const wide = layOut([1120, 1283, 1354, 773, 951].map((h) => ({ w: 961, h })), { w: 950, h: 770 }, opts);
  assert.equal(wide.pairs, true);
  const [work, experience, projects, skills, blog] = wide.tiles.map((t) => t.x);
  assert.ok(work === experience && experience < projects && projects === skills && skills < blog);
  assert.equal(layOut([1830, 2126, 2860, 1313, 1583].map((h) => ({ w: 371, h })), { w: 370, h: 700 }, { ...opts, gap: 8 }).pairs, false);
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
const lines = (id: string, label: string) => preview(id, pieces)?.rows.find((r) => r.label === label)?.lines;

test("the sidebar previews a card and connects it", () => {
  // The role that mentions it wins over the one whose company matches.
  assert.deepEqual(lines("work:Payments API", "role"), ["Lead"]);
  assert.deepEqual(lines("work:Payments API", "scale"), ["40+ services"]);
  assert.deepEqual(lines("role:Globex", "shipped"), ["Payments API", "Search"]);
  assert.equal(lines("role:Acme / Initech", "shipped"), undefined);
  assert.deepEqual(lines("project:Tool", "status"), ["Updated 2026-01-02"]);
  assert.deepEqual(lines("project:Tool", "written"), ["4 posts about it"]);
  assert.deepEqual(lines("post:p1", "about"), ["Tool"]);
  for (const id of ["work:Gone", "post:gone", "", "skill:Go"]) assert.equal(preview(id, pieces), null, id);
});
