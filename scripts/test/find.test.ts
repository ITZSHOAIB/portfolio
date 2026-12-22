import assert from "node:assert/strict";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { pathToFileURL } from "node:url";
import { createFinder, marksIn, passagesOf, snippet, stem } from "../../src/lib/agent/find.ts";
import { parseFrontmatter, parseList } from "../lib/frontmatter.ts";

const finder = createFinder(
  passagesOf({
    work: [{ name: "Payments API", context: "Acme", description: "Retry-safe payments with Kubernetes.", metrics: [{ value: "40+", label: "services" }], stack: ["Go"] }],
    experience: [{ role: "Engineer", company: "Acme", period: "Jan 2019 - Mar 2022", stack: ["Node.js"], summary: "Backend work.", highlights: ["Tested the billing service.", "Wrote search."], links: [] }],
    projects: [],
    skillGroups: [{ title: "Backend", featured: ["Node.js", "Kubernetes"], more: [] }],
    posts: [],
    postsOnPage: 3,
  }),
  { aliases: { money: "payments" }, ignore: ["Sam"] },
);
const first = (q: string) => finder.find(q).hits[0]?.passage.title;

test("stems meet across endings", () => {
  for (const word of ["tests", "tested", "testing"]) assert.equal(stem(word), "test");
  assert.equal(stem("shipping"), stem("shipped"));
});

test("finds by word, alias, prefix, typo and year", () => {
  for (const q of ["kubernetes", "k8s", "kuber", "kuberntes", "money", "does Sam know Kubernetes?"]) {
    assert.equal(first(q), "Payments API", q);
  }
  assert.equal(first("2020"), "Acme · Engineer");
  assert.equal(first("node js"), "Node.js");
});

test("says what it cannot find", () => {
  assert.deepEqual(finder.find("rust"), { hits: [], missing: ["rust"] });
  const partly = finder.find("kubernetes and rust");
  assert.equal(partly.hits[0].passage.title, "Payments API");
  assert.deepEqual(partly.missing, ["rust"]);
  assert.deepEqual(finder.find("what does he do?"), { hits: [], missing: [] });
});

test("odd input is safe", () => {
  for (const q of ["", "   ", "???", "constructor", "__proto__", "(*[", "a".repeat(5000)]) assert.deepEqual(finder.find(q).hits, [], q);
});

test("marks and snippets keep the text intact", () => {
  const text = `${"Filler words here. ".repeat(12)}Tested the billing service.`;
  const stems = new Set(["test"]);
  const [[a, b]] = marksIn(text, stems);
  assert.equal(text.slice(a, b), "Tested");
  const parts = snippet(text, stems);
  assert.deepEqual(parts.filter((p) => p.hit).map((p) => p.text), ["Tested"]);
  assert.ok(text.includes(parts.map((p) => p.text).join("").replaceAll("…", "")));
});

// The real page's own questions, when the site has them.
const root = process.cwd();
test("content/agent-checks.ts finds what it should", { skip: !existsSync(join(root, "content/agent-checks.ts")) }, async () => {
  const load = (name: string) => import(pathToFileURL(join(root, `content/${name}.ts`)).href);
  const [{ agentChecks }, { agent }, { profile }, { selectedWork }, { experience }, { githubProjects }, { skillGroups }] = await Promise.all(
    ["agent-checks", "agent", "profile", "selected-work", "experience", "github-projects", "skills"].map(load),
  );
  const posts = readdirSync(join(root, "content/posts")).filter((f) => f.endsWith(".md")).map((file) => {
    const { data } = parseFrontmatter(readFileSync(join(root, "content/posts", file), "utf8"));
    return { slug: file.slice(0, -3), title: data.title, description: data.description, tags: parseList(data.tags) };
  });
  const { find } = createFinder(
    passagesOf({ work: selectedWork, experience, projects: githubProjects, skillGroups, posts: posts as never, postsOnPage: 3 }),
    { aliases: agent.aliases, ignore: [profile.givenName] },
  );
  const wrong = (agentChecks as [string, string | string[] | null][]).flatMap(([ask, finds]) => {
    const got = find(ask).hits[0]?.passage.title ?? null;
    const ok = finds === null ? got === null : got !== null && [finds].flat().some((title) => got.includes(title));
    return ok ? [] : [`"${ask}" found ${got}, expected ${finds}`];
  });
  assert.deepEqual(wrong, []);
});
