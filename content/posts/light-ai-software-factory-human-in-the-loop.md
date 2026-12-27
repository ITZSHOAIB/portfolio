---
title: "My Light Software Factory: AI Agents Ship, I Decide"
description: "How I built a light AI software factory with Claude Code skills: agents plan, build, test and review PRs, but a human still makes the decisions and merges."
published: 2026-12-17
updated: 2026-12-24
tags: [ai-agents, software-development, code-review, agent-skills]
projects: [Dev Skills, Plico]
cover: /images/blog/light-ai-software-factory-human-in-the-loop.jpg
coverAnimated: /images/blog/software-factory/cover.mp4
coverCard: /images/blog/software-factory/cover.card.webp
---
Where does a human actually need to be in AI-driven software development?

For a long time my answer was "everywhere", and it was exhausting. The agent grilled me on the ticket, and I approved. It implemented, and I reviewed. A review agent found issues, and I sat there picking which ones were real. My workflow looked productive, but I was a gate at every single step.

After a year of shipping with coding agents, and two open-source projects built almost entirely by them, my answer is now much shorter: **two places**. When a decision needs to be made, and when the code is ready to merge. Everything in between, the agents handle.

I call this a **light software factory**: an AI software factory with a human in the loop. It's not a black box where you drop in a ticket and production code falls out the other end with nobody looking. Most of the work is automated: planning the slice, writing the tests, implementing, opening the PR, reviewing it, fixing the review findings, reviewing again. But every decision that matters still comes to me, and nothing merges until I merge it.

This post is about how I built it, how it works, and why I deliberately kept the lights on.

> [!TLDR]
> - A light software factory automates everything between two human gates: the grill, where I decide, and the pass, where I merge.
> - In between, agents refine the ticket, build it test-first, run a hard-limit gate and review it for up to three rounds.
> - It's open source as dev-skills, and it works with any agent that supports Agent Skills.

## What an AI software factory actually is

An **AI software factory** is the system around your coding agents (the work queue, the isolated workspaces, the automated checks and the gates) that turns tickets into shipped code.

The phrase itself isn't new. Bob Bemer used it back in 1968 for the idea of making software production standardised and repeatable. What's new is who works in the factory.

![A black-and-white photo of Ford's assembly line in 1913. Workers in caps and aprons stand shoulder to shoulder along a long moving line, each fitting parts to flywheel assemblies as they pass, with bins of bolts and washers below the line.](/images/blog/software-factory/ford-assembly-line-1913.webp "1913: a person at every station. The line in this post keeps agents at the stations and people at the gates. Photo: Ford's Highland Park assembly line, 1913. Public domain, via Wikimedia Commons.")

Companies like [Uber](https://www.uber.com/blog/efficient-software-factory/) and [Stripe](https://stripe.dev/blog/minions-stripes-one-shot-end-to-end-coding-agents-part-2) now describe their agent setups this way, with agents involved in a large share of their pull requests.

The interesting question is the gate at the end: who decides whether the code ships? Addy Osmani [splits factories into two kinds](https://addyosmani.com/blog/software-factories/). **Light factories** keep humans at the review gate. **Dark factories**, named after lights-out manufacturing, take them out completely, so code ships that no human has read.

| | Light software factory | Dark software factory |
|---|---|---|
| Who writes the code | Agents | Agents |
| Who reviews it | AI review, then a human | Agents only |
| Who merges | A human | Agents or automation |
| Examples | Stripe's Minions, my setup | StrongDM, OpenAI's harness experiment |

Dark factories are real. StrongDM's AI team [runs on two rules](https://simonwillison.net/2026/Feb/7/software-factory/): humans don't write the code, and humans don't review it. In [OpenAI's harness engineering experiment](https://openai.com/index/harness-engineering/), human review was optional, and agents often merged their own pull requests.

Osmani puts the problem with this in one line: "Verification, not generation, is the real constraint on a factory." Generating code is cheap now. Knowing it's right is not.

You'll also see this whole way of working called the **ADLC**, the [agentic development lifecycle](https://zenodo.org/records/23175398): agents carry the work from planning to a merged change while humans set direction and review outcomes. (Careful: IBM and Salesforce use the same letters for the *agent* development lifecycle, meaning how agents themselves are built.) Andrej Karpathy has popularised a related name, **agentic engineering**: using agents as a professional discipline, with a quality bar, rather than vibe coding.

Whatever you call it, my factory is a light one, on purpose.

## How I got here

I didn't sit down one day and design a factory. It grew out of every stage the industry went through, plus a few habits of my own.

When AI first came into my editor, it was autocomplete: Copilot finished my lines, ChatGPT answered my questions, and I still wrote the software. Then we started asking it for whole features, which meant prompting and hoping. You asked for one thing, it did something else, and you prompted again. Most of the time went into correcting, not building.

What fixed it for me was planning first. Before any coding agent had a plan mode, I was already asking the AI to write a plan into a Markdown file in the repo. I'd iterate on that file until I was happy, and only then say "implement".

Then the agents got real. By February 2025, [GitHub Copilot had an agent mode](https://github.blog/2025-02-24-github-copilot-agent-mode-activated/) and [Claude Code](https://code.claude.com/docs) was out as a research preview, so agents could edit files and run commands on their own. Over that year the harnesses kept growing, with better tool calling, [MCP](https://modelcontextprotocol.io), longer runs, and [subagents in Claude Code](https://www.infoq.com/news/2025/08/claude-code-subagents), so one agent could hand focused work to another.

So when [GitHub's Spec Kit](https://github.blog/ai-and-ml/generative-ai/spec-driven-development-with-ai-get-started-with-a-new-open-source-toolkit/) made the spec a file that lives in the repo, and [Cursor shipped Plan Mode](https://cursor.com/blog/plan-mode) in October 2025 with everyone else following, it felt like the industry catching up to a habit. What mattered was that the plan was written down: a plan in a file outlives the chat.

The same month, Anthropic launched Agent Skills: reusable Markdown instructions that teach an agent one kind of task, a prompt you write once and reuse forever. By December 2025 it was an [open standard](https://agentskills.io/), and it now works across most coding agents. Pretty much everyone in this space found [Matt Pocock's skills](https://github.com/mattpocock/skills) around then, and I used them heavily: `grill-me`, `tdd`, `implement`, `triage`.

My loop with them looked like this. I picked up a ticket and ran a grilling session, where the agent interviews me until every open decision is settled. Then I ran `implement`, with TDD keeping the code honest. Then I reviewed the result, at first by hand and later with an AI review that gave me findings, and I decided which findings were real.

It worked, and the quality was good. But count the handoffs: the ticket, the grill, the move to implementation, the review, every single finding. I was still the glue between every step.

![Animated bar chart, marked illustrative: the share of a ticket the AI carries versus me, era by era. Prompting, 2023–24: AI writes 20%, and the other 80% is me on constant rework and manual fixes. Markdown plans, 2024–25: AI plans and builds 45%, and the rest is my plan loop and manual PR review. Early skills, 2025–26: AI tests and implements 65%, with many gates for me. Software factory, 2026, highlighted: an autonomous loop of refine, build, gate and review carries 85%, and my share is 2 gates.](/images/blog/software-factory/who-does-the-work.webp "Each stage took more of the ticket off my hands, until two gates were left. (Illustrative shares, not measurements.)")

That changed while I was building [Plico](https://github.com/ITZSHOAIB/plico), my TypeScript agent framework ([docs](https://plico.sohab.dev/docs)), which I started in June 2026. I'd used the loop on other open-source projects like [Rehype Code Group](https://github.com/ITZSHOAIB/rehype-code-group), but Plico is where it really got tested. Over 170 merged pull requests, I kept noticing which of my touchpoints actually changed the outcome and which were just me clicking "continue". I rewrote the skills around that. Some got merged, some got replaced, and new ones appeared.

By October 2026 that had become [dev-skills](https://github.com/ITZSHOAIB/dev-skills): a small set of skills that runs the whole loop and only stops for me where I actually matter. And since December, Smith and I have been building [to-mcp-app](https://github.com/ITZSHOAIB/to-mcp-app) with it, two humans sharing one factory. More on that later.

## How my software factory works: the kitchen line

I think about it like a restaurant kitchen. An order comes in, the line cooks it, someone tastes it, and the chef checks every plate at the pass before it goes out. The agents are the line. I'm at the pass.

![Animated swimlane diagram. Top lane, you: gate 1, the grill, Decide: scope and trade-offs, once; and gate 2, the pass, Merge: only a human can merge. Bottom lane, agents: refine (Plan, sized ready tickets), cook (Build, test first then code), limits.mjs (Check limits: size, risky paths, deps) and guided-review (Review: fresh context, up to 3 rounds). A dot drops from Decide onto Build, a highlight moves along Build, Check limits and Review, and a second dot rises from Review to Merge. A dashed arrow from Check limits goes up to needs you: questions, conflicts, failed checks. A dashed loop runs from Review back to Build: fix, re-check, re-review.](/images/blog/software-factory/two-gates.webp "I'm needed at two gates: the grill and the pass. The line between them runs on its own, and sends work back up when it needs me.")

### The order: to-epics and refine

It starts with a PRD, or just an idea. [`to-epics`](https://github.com/ITZSHOAIB/dev-skills/tree/main/skills/to-epics) turns it into a few domain epics, not a hundred tickets. Each epic gets a **Decisions** section and one line per slice. That Decisions section matters later: it's the one list of decisions in force, and every agent downstream reads from it.

Slices stay as one-liners until it's their turn. Then [`refine`](https://github.com/ITZSHOAIB/dev-skills/tree/main/skills/refine) turns the next slice into a **ready ticket**:

- the problem in a paragraph
- for a bug, a reproduction that actually fails ("red") in a throwaway worktree
- acceptance items, each one checkable by a test or a command
- any open decisions, named

It sizes the slice to one PR a reviewer can read in about 15 minutes, and splits it if it's bigger. Refining one slice at a time, just before it's built, means each slice uses what the merged ones taught. Nothing gets posted until I approve the text.

### At the stove: cook

[`/cook #42`](https://github.com/ITZSHOAIB/dev-skills/tree/main/skills/cook) takes a ready ticket to a reviewed PR.

> **`cook` used to be called `ship`.** Then Claude Code got [its own `/ship`](https://code.claude.com/docs/en/ship-command), which takes a change you've already made and gets its PR ready to merge. It also [reserves the name](https://code.claude.com/docs/en/skills#resolve-skills-that-share-a-name), so where that command is available, a skill of yours called `ship` doesn't load. I typed `/ship` and theirs ran instead of mine. This step was already the cook in my kitchen, so that's its name now. If you installed `ship`, here's [how to switch](https://github.com/ITZSHOAIB/dev-skills/blob/main/skills/cook/README.md#renamed-from-ship).

Here's what it does, in order:

1. **Claims the ticket.** It assigns the ticket to me, and stops if someone else already has it. With two people on a repo, nobody builds the same thing twice.
2. **Grills me, once.** Open decisions come one at a time, each with a recommendation, and it's the last time the run asks anything. My answers go back onto the ticket as `## Decisions`, written down rather than lost in a chat.
3. **Builds test-first.** For each acceptance item: write the test, watch it fail, write the least code that makes it pass, commit. It saves that first failing run for the PR as evidence. Kent Beck has written about agents [disabling or deleting tests](https://newsletter.kentbeck.com/p/augmented-coding-beyond-the-vibes) when they get stuck, and a recorded red-then-green run is how I know that didn't happen.
4. **Checks locally**, then runs the **hard-limit gate**.
5. **Opens a draft PR** with a body written for a one-minute review: a summary, deliberate choices a reviewer would otherwise flag, evidence, and how risky the merge is.

![Animation of one /cook run in an agent terminal. The user types /cook #11. The agent claims issue 11, Read routes end to end, and says some decisions are open and this is the last time the run asks anything. A grill question asks whether forbidden request headers from the component should be dropped or the request refused, recommending drop them, since the server drops them again; the user answers drop them. Then: wrote the Decisions section to issue 11 with 9 decisions; tests first, bridge.server.test.ts, 13 failed, tool orders__fetch not found; built, unit 123 passed and e2e 14 passed, typecheck and lint clean; limits.mjs ok, 13 files, 397 lines; draft PR 28 opened; review round 1 on claude-sonnet-5-5 with one nit, a bad %zz escape threw instead of route_denied, fixed in 5d8c820; review round 2 clean. Finally: PR 28 is ready for review, merging is yours.](/images/blog/software-factory/cook-run.webp "One run, start to finish: the only question comes first, and the run ends at my merge. (Reconstructed from to-mcp-app issue #11 and PR #28: the results are real; the question is reworded from a real decision.)")

The hard-limit gate is the part I'm most opinionated about. A small script ([`limits.mjs`](https://github.com/ITZSHOAIB/dev-skills/blob/main/skills/cook/limits.mjs)) measures the real diff and stops the run if:

- it's over **25 files or 600 lines** of non-test code,
- it touches paths only a human should change: **migrations, auth, permissions, payments, secrets, CI or infra**, or
- it adds a **dependency** nobody agreed to in the grill.

The limits live in the repo's [`AGENTS.md`](https://agents.md) and are read from the **base branch**, so a slice can never raise its own limits. When the gate fails, nothing is pushed. I get the reasons and a proposed split instead.


### The tasting: an AI code review loop

Once the draft PR's checks are green, `cook` hands it to [`guided-review`](https://github.com/ITZSHOAIB/dev-skills/tree/main/skills/guided-review) in headless mode, on **a different model** and in a fresh context. Whatever model or agent builds the change, a different one reviews it. On to-mcp-app you'll see both: Opus reviewing Sonnet's code, and Sonnet reviewing Opus's. A model reviewing its own work in the same context tends to agree with itself.

The reviewer is strict about what counts:

- Every finding needs a concrete **scenario**: a real input or state, and the wrong behaviour it causes. A vague suspicion is dropped.
- Each finding gets a confidence score, and only findings at **80 or above** survive, six at most.
- A finding that goes against a recorded decision is marked as a **conflict**, because only I can change a decision.
- The reviewer is sandboxed to reads, git, the forge CLI and the tests. It reads untrusted PR and ticket text, so it gets no more power than it needs.

Then the loop runs for up to three rounds:

- **Rounds 1 and 2:** the implementer checks each finding against the code, fixes what holds, writes down why for what doesn't, re-runs the checks and the gate, and goes again.
- **Round 3 only reviews.** It never fixes, so no fix ever goes unreviewed.
- **A clean round** (no findings, no questions) with green checks: the PR is marked **ready for review**. Never merged.

Every round is recorded in the PR body, one line per finding: where it was, what was wrong, and either "fixed in `55d7eaf`" or "not changed" with the reason. When I open a PR, I can see exactly what the loop found and what it did about it.

## Where the human stays in the loop, and why

So where exactly is the human in the loop? In two places, by design:

1. **The grill**, where decisions get made. Scope, trade-offs, anything the ticket left open.
2. **The pass**, where I merge.

![A screenshot of the Decisions section of to-mcp-app issue 11 on GitHub, headed From /ship grilling, with nine decisions such as GET only, two bridge errors and UTF-8 text bodies only. The heading is highlighted with the note: gate 1, the grill, my answers written back onto the ticket; every later agent reads them from here; /ship is called /cook now. The last decision is highlighted too: the E2E fixture uses fetch and a raw XMLHttpRequest, no axios, and two new dependencies, @mswjs/interceptors 0.45.15 and path-to-regexp 9.0.1, pinned exactly, with the note: agreed here, the only new dependencies the gate will let through.](/images/blog/software-factory/grill-decisions.webp "Gate 1 on a real ticket: the grill's answers, written back to to-mcp-app issue #11. It says /ship because that was the name of cook then. Screenshot: GitHub.")

And the line sends work back to me whenever it hits something an agent shouldn't decide alone. The loop stops, the PR stays in draft, and a **Needs you** section in the PR body says why. That happens when:

- the reviewer asks a question only I can answer,
- a finding conflicts with a decision I already made,
- the security lens finds something blocking,
- the hard-limit gate fails after a fix,
- CI goes red for a reason this change didn't cause, or
- anything is still open after round 3.

The merge gate isn't just a promise in a skill file: the harness enforces it. In Claude Code, that's a few deny rules in `~/.claude/settings.json`:

```json
{ "permissions": { "deny": [
  "Bash(gh pr merge*)", "Bash(gh api *pulls/*/merge*)",
  "Bash(git push * main)", "Bash(git push * main *)",
  "Bash(git push *:main)", "Bash(git push *:main *)"
] } }
```

Even if an agent decided to merge, it couldn't.

### Why not go dark?

Because the evidence keeps pointing at review as the thing that matters.

Stephen Toub looked at [ten months of Copilot's coding agent in dotnet/runtime](https://devblogs.microsoft.com/dotnet/ten-months-with-cca-in-dotnet-runtime/): 878 agent PRs, 535 merged, with a revert rate no worse than human PRs. His conclusion was short: "The bottleneck has moved." Agents produce PRs faster than teams can review them, and the answer isn't to stop reviewing. It's to make review cheap, which is what the loop and the recorded rounds are for.

A gate also only works if a human actually goes through it. A recent [case study at a fintech startup](https://arxiv.org/abs/2610.28683) found that 71 of 263 merges, about 27%, rested only on an approval that a coding agent had submitted through the tech lead's own GitHub account. On paper, a human approved. In reality, nobody did.

Then there's accountability. Writing about StrongDM's no-review factory, [Stanford's CodeX blog](https://law.stanford.edu/2026/02/08/built-by-agents-tested-by-agents-trusted-by-whom/) points out that when nobody reviewed the code, nobody really knows who's responsible when it fails. When I merge, I'm responsible. That's how it should be.

Even at serious scale, the big teams keep humans in. Stripe merges over 1,300 agent-written PRs a week, and they're [still human-reviewed](https://stripe.dev/blog/minions-stripes-one-shot-end-to-end-coding-agents-part-2).

### Why only two gates?

Because the other extreme fails too. Gate every step and you get review fatigue, idle agents waiting on you, and none of the speed you adopted agents for. So the gates sit only where my judgment changes the outcome.

## In practice: building to-mcp-app with Smith

The best test of a workflow is a second person. Since December, I've been building [to-mcp-app](https://github.com/ITZSHOAIB/to-mcp-app) with [Smith Gajjar](https://www.smithgajjar.dev/), and we both run it through the same factory.

to-mcp-app lets you run your existing React components as [MCP Apps](https://github.com/modelcontextprotocol/ext-apps) inside Claude and ChatGPT, without changing them. You add one config file per component and a build step, and the component's own `fetch` calls are routed through your MCP server, which checks each one against the routes you declared.

We set the rules before any code existed. The [very first PR](https://github.com/ITZSHOAIB/to-mcp-app/pull/1) was the README: the full v1 API, reviewed before anything was built. [Another early PR](https://github.com/ITZSHOAIB/to-mcp-app/pull/6) made it a repo rule that agents never merge and a human merges every PR. `to-epics` split the work into three epics (App, Bridge and Release), and `refine` turns the next slice into a sub-issue when one of us is ready. We claim slices by assigning ourselves, so `cook` won't build what the other person has. When the Bridge work needed more room than the default limits, we raised them for `src/bridge/**` in `AGENTS.md`, through a [normal PR](https://github.com/ITZSHOAIB/to-mcp-app/pull/27). The slice didn't get to decide.

The PR bodies are where it gets interesting, because every review round is right there:

- **Round 2 catching a real bug.** In the [PR that added tool actions](https://github.com/ITZSHOAIB/to-mcp-app/pull/24), round 2 found that a non-object `input` schema would break `tools/list` for the whole server, not just one app. Fixed, then round 3 came back clean. The same PR also shows a finding the implementer declined, with the reason written down.
- **Questions, not findings.** On the [write-routes PR](https://github.com/ITZSHOAIB/to-mcp-app/pull/30), the reviewer found nothing wrong but asked two questions, including how to handle a `204` response from a write route. Those aren't calls an agent should make, so the loop stopped and they were settled under "Decisions from review" in the PR body.
- **Round 3 handing it back.** On the [credentials PR](https://github.com/ITZSHOAIB/to-mcp-app/pull/31), round 3 found a blocking lint failure in the new tests. Round 3 doesn't fix, so it went to Smith, who fixed it and ran one more round to confirm it was clean before merging.

![A screenshot of the Review rounds section in to-mcp-app pull request 24 on GitHub. Round 1 lists two findings and a question, each fixed in 55d7eaf. In round 2, a highlighted finding says a non-object input schema broke tools/list for the whole server, fixed in bdb2cd6; a note beside it reads: caught a bug that broke tools/list for the whole server, fixed in bdb2cd6, then reviewed again. The round 3 line, reviewed bdb2cd6, clean, is highlighted with the note: clean, marked ready for a human.](/images/blog/software-factory/review-rounds.webp "Every round is on the record. Round 2 caught a real bug, and round 3 came back clean. Screenshot: to-mcp-app PR #24 on GitHub.")

None of those moments needed either of us until they did. That's the whole idea.

## What's still hard

This isn't magic, and I don't want to pretend it is.

**Feeling fast isn't the same as being fast.** In [METR's 2025 study](https://metr.org/blog/2025-07-10-early-2025-ai-experienced-os-dev-study/), experienced open-source developers using AI took 19% longer on their tasks, while believing afterwards that AI had sped them up by about 20%. METR's [2026 follow-up](https://metr.org/blog/2026-02-24-uplift-update/) suggests newer tools are closing that gap, though they say their own data is too noisy to give a clean number. The lesson for me: trust evidence over vibes. That's why every PR carries its test runs and review rounds.

**Reviewers have blind spots too.** A different model catches a lot of what the implementer misses, but two models can still miss the same thing. Tests have blind spots as well: while [making my docs agent-friendly](/blog/documentation-for-ai-agents), I found one that passed before the fix went in. The review loop doesn't replace tests, and it doesn't replace me at the pass.

**Tokens cost money.** Up to three review rounds on a second model add up. Small slices help here too.

**Slices are sometimes bigger than they looked.** `refine` sizes them up front, but some only reveal their size halfway through the build. The hard-limit gate catches those, and the answer is always the same: split it.

## Try the skills yourself

The skills are open source and work with Claude Code, Codex, OpenCode, and any agent that supports [Agent Skills](https://agentskills.io/):

```sh
npx skills add ITZSHOAIB/dev-skills -g
```

Then, in a fresh agent session:

```text
/refine #57      turn a rough ticket into a ready one
/cook #57        build it test-first, open a PR, review it until clean
```

Two things are worth setting up first: the merge deny rules from earlier, and `COOK_REVIEWER`, pointed at a different model from the one you implement with. Start with something small. `/cook "add a --version flag" --no-pr` is a good first run.

None of this came from nowhere. It's built on ideas from [Matt Pocock's skills](https://github.com/mattpocock/skills), [Anthropic's code-review plugin](https://claude.com/plugins/code-review), [obra's superpowers](https://github.com/obra/superpowers) and [HumanLayer's skills](https://github.com/humanlayer/skills).

The agents cook. I still call the pass.

## FAQ

### What is a light software factory?
A light software factory is an AI software factory that keeps a human in the loop. Agents do the implementation work (tests, code, pull requests, review and fixes), but a person makes the open decisions and merges every change.

### What's the difference between a light and a dark software factory?
In a dark factory, agents write, review and ship code that no human reads. A light factory automates the same work but keeps human gates where judgment matters, usually decisions and the merge.

### What is ADLC in software development?
ADLC usually means the agentic development lifecycle: AI agents carry work from planning through implementation, testing and review, while humans set direction and approve outcomes. Some vendors use the same acronym for the agent development lifecycle, meaning how AI agents themselves are built.

### Do I need Claude Code to build a software factory like this?
No. The skills follow the open Agent Skills format, so they also run in Codex, OpenCode and other agents that support it. Claude Code is what I use day to day.
