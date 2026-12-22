import assert from "node:assert/strict";
import { test } from "node:test";
import { linked } from "../../src/lib/content/intro.ts";

const role = { role: "Engineer", company: "A & B", period: "2020 - 2022", stack: [], summary: "Did things.", highlights: [], links: [] };
const none = { work: [], experience: [role], projects: [], posts: [] };

test("the introduction's links become pieces, and dead ones stay text", () => {
  const out = linked("I built [things](A & B), then [wrote](blog) and [more](nowhere).", none);
  assert.equal(out.map((p) => p.text).join(""), "I built things, then wrote and more.");
  assert.deepEqual(out.map((p) => p.href), [undefined, "#experience", undefined, undefined, undefined, undefined, undefined]);
  assert.equal(out[1].card, "role:A & B");
  assert.equal(out[1].peek?.text, "Did things.");
});
