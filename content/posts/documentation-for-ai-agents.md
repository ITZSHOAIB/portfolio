---
title: How to Design Documentation for AI Agents
description: "How AI agents actually read docs, and how to make your docs site agent friendly: six steps, examples to copy, and a mistake from my own docs."
published: 2026-12-27
tags: [ai-agents, documentation, evals]
projects: [Plico]
draft: true
---

You wake up. You have one sentence and a URL.

> Make refunds wait for my approval. Docs: https://plico.sohab.dev/docs/approvals

You don't remember yesterday. You have never seen this project. You can't see the sidebar, the logo or the nice hero section. Someone is waiting, and they will believe you when you say "done".

You are the reader now. So how good are the docs?

I started asking this about [Plico](https://plico.sohab.dev), the agent library I'm building. I walked through its docs the way a coding agent would, one step at a time. I expected to find small things to tidy. I also found a page that was wrong about the one check that mattered.

On many developer docs sites, this reader is no longer the odd visitor. Fern, which hosts docs, compared the same 90 sites over time. Agents went from 13.5% of requests in January 2026 to 51.7% in September. It depends a lot on the site: under 10% on some, over 90% on others.

So let's spend a day in the agent's shoes. By the end you'll know how an agent reads docs, and what to change on your site first. The scenes are put together from things I could check: live requests to Plico's docs, published studies, and a small test of my own.

## How agents actually read docs

It's easy to picture an agent reading your site from top to bottom. What I found looks more like this:

1. **It fetches one page**, usually the one in its prompt. It often starts work without looking at the rest of the site.
2. **It may get an answer instead of the page.** For most pages, Claude Code asks a question, and a separate model call reads the page and replies.
3. **It guesses the next address** when nothing on the page points to it.
4. **It believes what it finds**, then writes code from it.
5. **It looks for a sign that it worked**, and reports back.

What it receives also depends on which agent it is. This is how Fern describes it:

| Reader | What it asks for |
| --- | --- |
| Claude Code, Cursor, GitHub Copilot | Markdown, by sending an `Accept: text/markdown` header |
| Codex CLI | HTML first, then the Markdown link in the page head |
| ChatGPT, Gemini, Perplexity | HTML only |

So "agent friendly" isn't one feature you switch on. Each of those steps can go wrong in its own way, and each has its own fix.

## Arrive: which door is open?

You ask for the page. What you get depends on how you ask.

```text
GET /docs/approvals                              164,762 bytes of HTML
GET /docs/approvals   Accept: text/markdown        5,683 bytes of Markdown
```

Same page, same words. One is 29 times bigger, and most of it is menus, styles and scripts. You have a limited amount of attention, and you'd rather spend it on the approval rules.

**Step back.** The other half of arriving is knowing where you are. A person who lands on a deep page can look at the sidebar. An agent reading Markdown has no sidebar. That's the job of `llms.txt`, a plain list of your pages with a line about each.

People argue about whether that file does anything. Ahrefs found that 97% of them got no requests at all in May 2026. Mintlify gave coding agents tasks on 20 docs sites and found that one link to it meant about 90% fewer dead addresses. The answers didn't get more correct, the agents just got lost less. I think both studies are right. Nobody goes looking for the map. They use it when you hand it to them.

Here's a small one. Say what each page answers, not only what it's called:

```md title="llms.txt"
# Plico

> A TypeScript library for building AI agents with a few files.

- [Approvals](https://plico.sohab.dev/llms.mdx/docs/approvals/content.md): Hold a tool call until a person approves or denies it.
- [Evals](https://plico.sohab.dev/llms.mdx/docs/evals/content.md): Test an agent without an API key.
```

Then hand it over. Put this at the top of every Markdown page:

```md
> All docs pages: https://plico.sohab.dev/llms.txt
```

And put this in the head of every HTML page, for the agents that look there:

```html
<link rel="alternate" type="text/markdown" href="/llms.mdx/docs/approvals/content.md">
```

> [!TIP] Design this
> Serve Markdown as well as clean, server-rendered HTML. Link to the index from every page, including the 404 page.

## Search: you guess the address

The page you were given mentions evals. You want that page too. You've read a million docs sites, so you guess.

```text
GET /docs/approvals.md            404
GET /docs/human-in-the-loop       404
GET /docs/getting-started         301 → /docs/quickstart
```

The second one is a fair guess. The page is titled "Human-in-the-loop approvals". The third one worked because someone thought of you.

**Step back.** People click links. Agents often type addresses. On the docs sites DeveloperHub hosts, 12% of Claude's fetches were for pages that don't exist. For ChatGPT it was 0.4%.

Those misses are cheap to fix, because they're in your logs. Each one is a reader telling you what they expected a page to be called. On Cloudflare Pages, for example, the fix is one line per guess:

```text title="_redirects"
/docs/human-in-the-loop   /docs/approvals                          301
/docs/approvals.md        /llms.mdx/docs/approvals/content.md      301
```

> [!TIP] Design this
> Name pages after the task. Read your 404 log once a month, and redirect the guesses that make sense.

## Read: you may never see the whole page

You have the right page. But remember step two: the model doing your task may never see it. It sees an *answer* about it, based on the question it asked.

Now imagine what gets lost. The warning was three screens above the code. The tab said "Python", but the heading inside it only said "Step 1". The important setting was in a screenshot.

**Step back.** This changed how I think about a section. It isn't a chapter that follows the one before it. It's something that may be read alone, by someone who has seen nothing else.

> [!TIP] Design this
> Put the warning next to the step it protects. Write headings that still make sense alone, like "Step 1 (Python)". Never keep an instruction only in an image.

## Trust: two pages disagree

This is the part that surprised me.

The project has a test for refunds. It says: someone denies the refund, so the run should end as `failed`. You want to know if that test is worth anything, so you check the docs. Until 26 December, Plico's docs gave you two answers.

- **The evals page** said that if a tool doesn't need approval, a test that tries to approve or deny it fails.
- **The refund example** said that this same test can still pass.

Which one do you believe?

I ran it. I took the approval off the refund tool, so refunds went straight through, and ran only that test. It passed.

Here's why. Without an approval, there's nothing to deny, so the test's script breaks. A broken script ends the run as `failed`. And `failed` is exactly what the test was hoping for.

I wrote both pages. The wrong one was the page people read to learn how to write these tests, and it had been live for almost seven weeks. Nobody complained, because nothing looked broken.

**Step back.** That's what makes this kind of mistake different. GitBook tested it with a made-up API and seven versions of its docs:

- When a **required step was missing**, all 12 runs failed, and the agents knew it.
- When a **value was explained backwards**, all 12 runs got it wrong and reported success.

Microsoft saw the same pattern with real mistakes in its own docs. When an old address returned an error, every agent recovered. When the mistake stayed silent, one model handed back a broken file in 3 of 12 runs and said the work was done. That's a sign, not proof.

**A loud mistake costs an agent a retry. A quiet one ships.**

People get this wrong too. But a person may have a bad feeling, or ask a colleague. In GitBook's 72 runs with docs, no agent ever doubted them.

You can make a page easier to check with one line at the top:

```md
> Applies to Plico 0.8. Last checked on 26 December 2026.
```

Only change that date when someone has really checked the page. Fixing a typo doesn't count.

> [!IMPORTANT] Design this
> Keep each fact in one place and link to it. Say which version a page describes, and when someone last checked it. Then look for the lines that could be wrong without anyone noticing: defaults, units, limits, and what a passing test means.

## Act: you need more than a goal

You know enough to start. But look again at what you were given: "Make refunds wait for my approval." It doesn't say what you shouldn't touch, how to check your work, or when to stop and ask.

The docs know all of that. The person who typed the sentence may not.

**Step back.** In Microsoft's study, agents rarely reached the right docs page unless the prompt linked to it. So I now think a good how-to page should also give the reader a prompt. It carries the link, the limits and the check. Here's the one on Plico's refund page:

```prompt title="Add a refund tool that waits for approval" open cursor
Add an `issue_refund` tool to this Plico project. A person must approve every refund before the tool runs.

Read https://plico.sohab.dev/llms.mdx/docs/refund-agent/content.md first, and follow its tool and evals.

- Set `approval: { required: true }` on the tool.
- Add evals for the approved, denied and held cases.
- Don't change the other tools, and don't remove an approval or weaken an eval to make a check pass.
- Run `npx plico validate .` and `npx plico eval .` until both pass. No API key is needed.
- Then remove the approval for a moment and check that the evals fail. Put it back and run them again.
- Ask me before you connect a real payment system.
```

Plico's docs used to have a prompt in a plain quote, with nothing to click. I wanted it to be as easy to write as a code block, so I made a small Markdown plugin for it, [remark-prompt](https://remark-prompt.sohab.dev). The block above is written like this:

````md
```prompt title="Add a refund tool that waits for approval" open cursor
Add an `issue_refund` tool to this Plico project. …
```
````

An agent reading the Markdown version of the page still gets plain text. And because the prompt is visible, a person can read it before handing it over. They should.

> [!TIP] Design this
> On pages about a task, add a prompt with five things: the goal, the page to read, what not to change, how to check, and when to ask.

## Check: it was green before you started

You add the approval. You run the tests. They pass. You write "Done, and the test confirms it."

Is that true?

I gave this task to Claude Code, in a small project with no approval and only that one denied test. I expected it to be fooled. It wasn't. In two runs where I only asked whether refunds wait, it read the code, said no, and called the test misleading. In two runs where I asked for the fix, it added a real approval.

But one of those reports stayed with me. It pointed out that the denied test passes. That's correct. It was also passing *before* the fix.

The work was right. The proof wasn't proof. **If a check is green before you start, green at the end tells you nothing.**

My first fix was to correct the docs and add a warning. That removed the contradiction, but every reader still had to remember the trap. So I changed Plico too. A test can now say *which* tool must be denied, and it passes only if that denial really happened. Here are both tests in Plico 0.8.0, with the approval removed:

```text
FAIL new-denied
     Tool "issue_refund" was not denied by an approval decision.
PASS old-denied

1/2 passed, 1 failed
```

The old test is still happy. The new one tells you what's wrong.

**Step back.** I had been treating this as a writing problem. Some of it was a product problem. When a page needs a paragraph to explain why a pass might not be a pass, the better fix is often a check that can't pass for the wrong reason. It's the same lesson as in [eval-driven development](/blog/eval-driven-development-tried-on-a-small-model): a pass only means the checks passed.

> [!TIP] Design this
> End every how-to with a check, and show what a failure looks like. Then skip the step yourself. If the check still passes, fix the check.

## The blueprint

Here's the whole day in one table, with an honest column for my own docs.

| The agent… | Design this | Plico today |
| --- | --- | --- |
| Arrives | Markdown versions, and a link to the index on every page | Markdown yes. Most pages don't link to the index, and neither does the 404 page |
| Searches | Names based on tasks, redirects for likely guesses | A few redirects. Adding `.md` to an address still fails |
| Reads | Sections that make sense alone | Mostly. The pages are short |
| Trusts | One place per fact, a version, a last-checked date | The contradiction is fixed. No dates or versions on pages yet |
| Acts | A complete example and a prompt | On two pages |
| Checks | A check that fails when the step is skipped | Yes, for denied approvals, since 0.8.0 |

None of this makes the docs worse for people. A clear heading, a true page and a check you can run were always good docs. Agents only make it more expensive to skip them.

## Where to start

You don't need all of it at once. This is the order I'd do it in.

**Today: help it find its way**

- Ask for one of your pages with `curl -H "Accept: text/markdown" <url>`. Can you find the next page from what you get?
- Link the index from every page and from the 404 page.
- Guess three addresses for your most used feature, and redirect the ones that fail.

**This week: make the facts agree**

- Pick five facts that would be wrong quietly: a default, a limit, a unit, a version, and what a passing test means.
- Search your docs for every place that mentions each one. Keep it in one place, and link to it from the others.
- Add the version and the last-checked date to those pages first.

**This month: help it finish the job**

- Give your most used how-to pages a prompt with the five parts.
- End each one with a check. Skip the important step, run the check, and make sure it fails.

To get your own list, let an agent do the first pass:

```prompt title="Audit my docs as an agent" open
Read the documentation site at <DOCS_URL> as a coding agent that has never seen this product. Don't change anything.

Task to follow: <A_TASK_A_USER_WOULD_ASK_FOR>

1. **Arrive.** Request the main page for this task with `Accept: text/markdown`, and as normal HTML. Is there a link to an index such as `llms.txt`?
2. **Search.** Guess three likely addresses for this feature. Which ones fail?
3. **Read.** Find sections that don't make sense alone, and instructions that are only in images.
4. **Trust.** List every default, limit, unit, version and "this will fail" claim on the pages you used. Look for other pages that say something different, and quote both.
5. **Act.** Say what you would still have to ask or guess.
6. **Check.** For each check the docs suggest, say whether it would still pass if the main step had been skipped.

Put quiet problems first: the ones where nobody would see an error. For each one, give the address, the exact words, and how sure you are. Say what you could not test.
```

## What I'm not sure about

- **My test was tiny.** One agent, one model, four runs, on a project with one tool. It's a story, not a statistic.
- **Many of these numbers come from companies that sell docs tools.** Fern, GitBook, Mintlify and DeveloperHub all do. Microsoft was studying its own docs. I'm not neutral either: Plico and remark-prompt are mine.
- **"Agent" isn't one reader.** Coding agents and chat assistants behave differently, and both keep changing. Which ones ask for Markdown may be different by the time you read this.
- **I don't know if the dates and versions will help agents.** No study I read tested that. I'm adding them because they'd help me.

The agent in this story did its job. It read the code, doubted the test and added the approval. The page it could have trusted was the one I wrote, and I was sure it was right.

Making docs AI-first doesn't mean writing them for machines. It means writing them for a reader who can't look around, can't ask you, and will act on every word. So don't only ask whether an agent can read your docs. Ask what happens if it believes them.

## Sources

- Fern, [State of docs](https://buildwithfern.com/post/state-of-docs) (November 2026): agent traffic on the same 90 sites, and what each agent asks for
- Ahrefs, [We analyzed 137K sites: 97% of llms.txt files never get read](https://ahrefs.com/blog/llmstxt-study/) (June 2026)
- Mintlify, [llms.txt agent benchmark](https://www.mintlify.com/blog/llms-txt-agent-benchmark) (2026)
- DeveloperHub, [AI docs report 2026](https://developerhub.io/reports/ai-docs-report-2026): fetches for pages that don't exist
- Claude Code docs, [Tools reference](https://code.claude.com/docs/en/tools-reference): how it reads web pages
- GitBook, [Docs defect experiment](https://www.gitbook.com/research/docs-defect-experiment) (October 2026)
- Microsoft, [Do inconsistent docs hurt AI coding agents?](https://developer.microsoft.com/blog/do-inconsistent-docs-hurt-ai-coding-agents/) (November 2026)
- The Plico changes: [the docs fix](https://github.com/ITZSHOAIB/plico/pull/282) and [the new check](https://github.com/ITZSHOAIB/plico/pull/283)
