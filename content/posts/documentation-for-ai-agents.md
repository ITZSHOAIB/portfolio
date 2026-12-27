---
title: Designing Documentation Sites in the Age of AI Agents
description: "Documentation for AI agents, from the agent's side: how agents find, read and trust your docs, and how to make a docs site agent-friendly, with examples."
published: 2026-12-27
tags: [ai-agents, documentation, evals]
projects: [Plico, Rehype Code Group]
cover: /images/blog/documentation-for-ai-agents.jpg
coverAnimated: /images/blog/docs-for-agents/cover.webp
coverCard: /images/blog/docs-for-agents/cover.card.webp
---

You wake up. You have one sentence and a URL.

> Make refunds wait for my approval. Docs: https://plico.sohab.dev/docs/approvals

You don't remember yesterday. You've never seen this project, and you can't see the sidebar, the logo or the nice hero section. Someone is waiting, and they'll believe you when you say "done".

That's roughly how a coding agent meets your docs. So how good are they, from there?

![The same address seen two ways. What you see: a screenshot of Plico's Human-in-the-loop approvals page, with its logo, search box, sidebar and buttons. What an agent gets: plain Markdown that starts with the heading Human-in-the-loop approvals, the path /docs/approvals, and the first lines of text.](/images/blog/docs-for-agents/two-readers.webp "Same address, two readers. Screenshot and Markdown from Plico's docs, 27 December 2026.")

I thought I knew the answer for mine. I've built the docs sites for four of my open-source libraries, and one of those libraries, [rehype-code-group](https://rehype-code-group.sohab.dev), exists to make docs better: it adds the tabs you click to switch between npm and pnpm. [react-admin uses it](https://github.com/marmelab/react-admin/blob/master/docs_headless/astro.config.mjs) in one of its docs sites, and npm counted [about 42,000 downloads](https://www.npmjs.com/package/rehype-code-group) in the last 30 days.

Then I read my own docs the way an agent would. I started with [Plico](https://plico.sohab.dev), the agent app kit I'm building, and expected a few small things to tidy. I found those. I also found a page that was wrong about the one check that mattered.

It's worth doing, because agents aren't rare visitors anymore. Fern, which hosts docs, [compared the same 90 sites over time](https://buildwithfern.com/post/state-of-docs): agents went from 13.5% of requests in January 2026 to 51.7% in September. It varies a lot, from under 10% on some sites to over 90% on others.

This post is one day in the agent's shoes, from the first request to "done", and what documentation for AI agents has to get right at each step.

> [!TLDR]
> - Agents read docs differently from people. They ask for Markdown, guess addresses, read parts of a page, and believe what they read.
> - A loud mistake in your docs costs an agent a retry. A quiet one ships.
> - Agent-friendly documentation needs six things: a door, a map, sections that work alone, facts that agree, a prompt, and a check that can fail.

The agent's log below is made up. The facts aren't: they come from live requests to real docs, published studies, and a small test of my own. I use my own docs as the first example each time, and where they fall short, I'll point you to someone who does it better.

## Arrive: give agents Markdown and llms.txt

> **Agent's log.** I asked for one page. I got the page, plus 28 pages' worth of everything else.

What an agent gets depends on how it asks. Here's one page of Plico's docs, asked for both ways:

```text
GET /docs/approvals
  as HTML       164,762 bytes
  as Markdown     5,683 bytes
```

It's [the same page](https://plico.sohab.dev/docs/approvals) with the same words. The HTML is 29 times bigger, and most of the extra is menus, styles and scripts. Plico isn't special here: [Stripe's refunds page](https://docs.stripe.com/refunds) was about 1 MB as HTML and 26 KB as Markdown when I asked. An agent's attention is limited, and I'd rather it went on the approval rules.

![Animated receipt for one docs page. The words: 5,683 bytes. The rest: 159,079 bytes. Total: 164,762 bytes, 29 times the words. An AI agent stares at the total with wide eyes.](/images/blog/docs-for-agents/the-bill.webp "The same page, itemised. The words are the small number.")

That doesn't mean you can forget the HTML. On Evil Martians' site, [Claude Code asked for Markdown 88% of the time, and ChatGPT's fetcher 0.7%](https://evilmartians.com/chronicles/which-ai-actually-reads-your-site-two-months-of-llm-traffic-measured). It's one site, but it shows why you need both: a Markdown version for coding agents, and clean, server-rendered HTML for everyone else.

The other half of arriving is knowing where you are. A person who lands on a deep page looks at the sidebar. An agent reading Markdown doesn't have one. That's the job of [`llms.txt`](https://llmstxt.org), a plain list of your pages with a line about each.

Does anyone read that file? The studies seem to disagree. Ahrefs found that [97% of the `llms.txt` files it checked](https://ahrefs.com/blog/llmstxt-study/) got no requests at all in May 2026. Mintlify gave coding agents tasks on 20 docs sites and found that [one link to the file](https://www.mintlify.com/blog/llms-txt-agent-benchmark) meant about 90% fewer dead addresses. The answers didn't get more correct, but the agents got lost less.

I think both are right. **Nobody goes looking for the map, but they use it when you hand it to them.** And handing it over takes one line at the top of each Markdown page:

```md
> All pages: https://remark-prompt.sohab.dev/llms.txt
```

So serve Markdown, and link to the index from every page, including the 404. Here's who does it:

- **[remark-prompt](https://remark-prompt.sohab.dev/docs/)**, a small Markdown plugin of mine, starts its Markdown pages with that line, and answers in Markdown when an agent asks for it.
- **[rehype-code-group](https://rehype-code-group.sohab.dev)** links to its list from the head of its HTML pages.
- **[Claude Code](https://code.claude.com/docs)** and **[Next.js](https://nextjs.org/docs)** put the pointer at the top of the page too. Plico has the list, but most of its pages don't mention it yet.

## Search: expect agents to guess your URLs

> **Agent's log.** Three guesses, one hit. In my defence, they were good guesses.

The approvals page mentions evals, so the agent wants that page too. People click links. Agents often type addresses, because they've read a million docs sites and think they know where things live. Here are three guesses on Plico's docs:

```text
404  /docs/approvals.md
404  /docs/human-in-the-loop
301  /docs/getting-started
```

![Animation of an AI agent walking past three doors, one for each address it guessed. The doors for /docs/approvals.md and /docs/human-in-the-loop answer 404 and stay shut. The door for /docs/getting-started answers 301 and opens.](/images/blog/docs-for-agents/three-guesses.webp "Two shut doors, and one that somebody had left open.")

The second one is a fair guess, since the page is titled "Human-in-the-loop approvals". The third one worked only because a redirect to the quickstart was already there.

How often does this happen? On the docs sites DeveloperHub hosts, [12% of Claude's fetches were for pages that don't exist](https://developerhub.io/reports/ai-docs-report-2026). For ChatGPT it was 0.4%.

Those misses are in your logs, and I'd read them as feedback: each one tells you what a reader expected a page to be called. The fix is often one line in your redirects:

```text
/docs/human-in-the-loop   /docs/approvals   301
```

My rule is to name pages after the task, and redirect the guesses that make sense. You won't catch them all, so the 404 page has to point the way back:

- **Plico** redirects `/docs/getting-started`, a very likely guess, to the quickstart.
- **remark-prompt** answers an agent's wrong address with a real 404, in Markdown, that links to the full list. **rehype-code-group**'s 404 page has the link in its head.
- **[Cloudflare](https://developers.cloudflare.com)** and **Next.js** do the same, and Claude Code's docs also suggest related pages.

## Read: write sections that work alone

> **Agent's log.** Read the page. Well, someone read it and told me about it.

This one changed how I think about a page. For most pages, Claude Code doesn't put the whole text in front of the model doing the task. It asks a question about the page, and [a separate model call reads the page and answers](https://code.claude.com/docs/en/tools-reference). So the agent may be working from an answer *about* your docs.

Think of sending a colleague to read a page and call you back. They'll tell you the step. They may not mention that the warning was three screens above it, that the tab said "Python" while the heading inside only said "Step 1", or that the setting you needed was in a screenshot.

![A dark docs page with only one section lit, headed Step 1, where an AI agent is looking. In the dark: the warning, too far up the page; the language, only on the tab; and the setting, only in the image.](/images/blog/docs-for-agents/one-section.webp "The lit part is what comes back. The rest was on the page too.")

A section isn't a chapter that follows the one before it. It's something that may be read alone, by someone who has seen nothing else. In practice that means three things: put the warning next to the step it protects, write headings that still make sense alone, like "Step 1 (Python)", and never keep an instruction only in an image.

- **rehype-code-group**'s [getting started page](https://rehype-code-group.sohab.dev/docs/getting-started/) says what you need before the first step: the Node.js version, and that it only works with `import`. In Markdown, its tabs keep their names, like `labels=[npm, pnpm]`.
- **remark-prompt**'s [Nextra page](https://remark-prompt.sohab.dev/docs/setup/nextra/) lists the exact errors a new site can show, each with its fix, so an agent that sees one can match it.
- **[Next.js](https://nextjs.org/docs/app/getting-started/installation)** lists what to read first at the top of the page, and turns each tab into its own labelled block.

## Trust: quiet mistakes are the dangerous ones

> **Agent's log.** Two pages. Two answers. Both very confident.

This is the part that surprised me.

The project has a test for refunds. It says: someone denies the refund, so the run should end as `failed`. Is that test worth anything? Until [I fixed it on 26 December](https://github.com/ITZSHOAIB/plico/pull/282), Plico's docs gave two answers:

- **The evals page** said that if a tool doesn't need approval, a test that tries to approve or deny it fails.
- **The refund example** said that this same test can still pass.

![Screenshots of two pages of Plico's docs with one line highlighted in each. The evals page, marked It fails: An approval.decide step that does not follow a tool call needing approval fails the case. The refund example, marked It passes: If issue_refund has no approval gate, the case still passes.](/images/blog/docs-for-agents/two-answers.webp "Both pages as they were just before the fix. The highlights and labels are mine.")

So I ran it. I took the approval off the refund tool, so refunds went straight through, and ran only that test. It passed.

Here's why. Without an approval there's nothing to deny, so the test's script breaks. A broken script ends the run as `failed`. And `failed` is exactly what the test was hoping for.

I wrote both pages. The wrong one was the page people read to learn how to write these tests, and it had been live for almost seven weeks. Nobody complained, because nothing looked broken.

That's what makes this kind of mistake different, and others have measured it. [GitBook tested it](https://www.gitbook.com/research/docs-defect-experiment) with a made-up API and seven versions of its docs. When a required step was missing, all 12 runs failed, and the agents knew it. When a value was explained backwards, all 12 runs got it wrong and reported success.

![Animation of two mistakes in GitBook's test. A loud mistake, a missing step: the agent stops at a barrier, and 12 of 12 runs failed and knew it. A quiet one, a value explained backwards: the agent follows a sign saying This way off a cliff and says Done, and 12 of 12 runs were wrong but said it worked.](/images/blog/docs-for-agents/loud-and-quiet.webp "Same docs, two kinds of mistake. Only one of them tells you. (Numbers from GitBook's experiment.)")

[Microsoft saw something similar](https://developer.microsoft.com/blog/do-inconsistent-docs-hurt-ai-coding-agents/) with real mistakes in its own docs. When an old address returned an error, every agent recovered. When the mistake stayed silent, one model sometimes handed back a broken file and said the work was done. That was 3 runs out of 12, so read it as a sign rather than proof.

**A loud mistake costs an agent a retry. A quiet one ships.** A person may get a bad feeling, or ask a colleague. In GitBook's 72 runs with docs, [no agent ever doubted them](https://www.gitbook.com/research/docs-defect-experiment).

> [!IMPORTANT] Look for the quiet ones
> Keep each fact in one place and link to it. Then look for the lines that could be wrong without anyone noticing: defaults, units, limits, and what a passing test means.

It also helps to say which version a page describes, and when it last changed:

- **Plico**'s [evals page](https://plico.sohab.dev/docs/evals) now says which versions don't have the new check, right beside the check. That's what I should have done from the start.
- **Next.js** and **[Vercel](https://vercel.com/docs)** put a `lastUpdated` date at the top of their Markdown pages.
- **[Kubernetes](https://kubernetes.io/docs/tasks/tools/install-kubectl-linux/)** also shows the change behind the date.

But "updated" may only mean that someone fixed a typo. What I'd like to see is one more line, and I haven't added it to my own docs yet:

```md
> Applies to version 0.8. Last checked on 26 December 2026.
```

## Act: hand the agent a prompt

> **Agent's log.** I know what to do. Nobody has told me what *not* to do.

Look again at the task: "Make refunds wait for my approval." It doesn't say what the agent shouldn't touch, how to check the work, or when to stop and ask. The docs know all of that. The person who typed the sentence may not.

In Microsoft's study, [agents rarely reached the right docs page unless the prompt linked to it](https://developer.microsoft.com/blog/do-inconsistent-docs-hurt-ai-coding-agents/). So I now think a good how-to page should also give the reader a prompt, with the link, the limits and the check already in it. Here's the one on [Plico's refund page](https://plico.sohab.dev/docs/refund-agent):

```prompt title="Add a refund tool that waits for approval" open
Add an `issue_refund` tool to this Plico project. A person must approve every refund before the tool runs.

Read https://plico.sohab.dev/llms.mdx/docs/refund-agent/content.md first, and follow its tool and evals.

- Set `approval: { required: true }` on the tool.
- Add evals for the approved, denied and held cases.
- Don't change the other tools, and don't remove an approval or weaken an eval to make a check pass.
- Run `npx plico validate .` and `npx plico eval .` until both pass. No API key is needed.
- Then remove the approval for a moment and check that the evals fail. Put it back and run them again.
- Ask me before you connect a real payment system.
```

Plico's docs used to have a prompt in a plain quote, with nothing to click. I wanted it to be as easy to write as a code block, so I made [remark-prompt](https://remark-prompt.sohab.dev). The block above is written like this:

````md
```prompt title="Add a refund tool that waits for approval" open
Add an `issue_refund` tool to this Plico project. …
```
````

An agent reading the Markdown version of the page still gets plain text. And because the prompt is visible, a person can read it before handing it over. They should.

For any page about a task, I'd put five things in the prompt: the goal, the page to read, what not to change, how to check, and when to ask. A few worth copying from:

- **remark-prompt**'s [quick start](https://remark-prompt.sohab.dev/docs/quick-start/) opens with a prompt that sets it up for you, and asks the agent to say which files it changed.
- **rehype-code-group**'s setup prompt tells the agent to change only what's needed, and to say which guide it followed.
- **[Expo](https://docs.expo.dev/get-started/create-a-project/)** tells agents how to report a mistake in the docs, and to get a yes from the person before sending it. That's the one I'd copy first.

## Check: write a check that can fail

> **Agent's log.** All tests pass. They also passed before I arrived. Hmm.

The agent adds the approval, runs the tests, and they pass. It writes "Done, and the test confirms it." Is that true?

I gave this task to Claude Code, in a small project with no approval and only that one denied test. I expected it to be fooled. It wasn't. In two runs where I only asked whether refunds wait, it read the code, said no, and called the test misleading. In two runs where I asked for the fix, it added a real approval.

But one of those reports stayed with me. It pointed out that the denied test passes. That's correct. It was also passing *before* the fix.

The work was right. The proof wasn't. **If a check is green before you start, green at the end tells you nothing.**

My first fix was to correct the docs and add a warning, but then every reader still had to remember the trap. So [I changed Plico too](https://github.com/ITZSHOAIB/plico/pull/283). A test can now say *which* tool must be denied, and it passes only if that denial really happened. Here are both tests in Plico 0.8.0, with the approval removed:

```text
FAIL new-denied
     Tool "issue_refund" was not denied by an approval decision.
PASS old-denied

1/2 passed, 1 failed
```

![Animated table of two tests, before and after the fix. The old test passes both times, so it proves nothing. The new test fails before the fix and passes after it, so it proves the fix.](/images/blog/docs-for-agents/green-before.webp "A useful check changes colour when you do the work.")

The old test is still happy. The new one tells you what's wrong.

I thought this was a writing problem, and some of it was a product problem. If a page needs a paragraph to explain why a pass might not be a pass, fix the check. It's the same lesson as in [eval-driven development](/blog/eval-driven-development-tried-on-a-small-model): a pass only means the checks passed.

So end every how-to with a check, and show what a failure looks like. Then skip the step yourself, and see if the check notices.

- **remark-prompt**'s quick start ends with what failure looks like: "If you see a plain code block instead, the plugin isn't running. If the block is there but Copy does nothing, the script isn't loaded." An agent knows which step to go back to.
- **Plico**'s [page for coding agents](https://plico.sohab.dev/docs/agents) has a table of commands, with what each one proves.
- **Kubernetes** ends its `kubectl` page with a command to run, what you should see, and the error you'll get if it isn't set up.

## The blueprint for agent-friendly docs

![Animated map of an AI agent's day with six stops. 1, Arrive: a door and a map. 2, Search: guessable names. 3, Read: whole sections. 4, Trust: facts that agree. 5, Act: a prompt. 6, Check: a check that can fail.](/images/blog/docs-for-agents/the-day.webp "The agent's day, and what your docs need at each stop.")

Here's the whole day in one table:

| The agent… | Design this | See it done |
| --- | --- | --- |
| Arrives | Markdown versions, and a link to the index on every page | remark-prompt, rehype-code-group, Claude Code, Next.js |
| Searches | Names based on tasks, redirects, a 404 that helps | Plico, remark-prompt, Cloudflare, Next.js |
| Reads | Sections that make sense alone, labelled tabs | rehype-code-group, remark-prompt, Next.js |
| Trusts | One place per fact, a version, a last-checked date | Plico for versions. Next.js, Vercel and Kubernetes for dates |
| Acts | A complete example and a prompt | Plico, remark-prompt, rehype-code-group, Expo |
| Checks | A check that fails when the step is skipped | Plico since 0.8.0, remark-prompt, Kubernetes |

None of my sites does all of it. Most of Plico's pages don't link to the index, and adding `.md` to an address fails. rehype-code-group still sends HTML when you ask for Markdown. None of them has a last-checked date. Writing this post gave me my own to-do list.

None of it makes the docs worse for people, either. A clear heading, a true page and a check you can run were always good docs. Agents just raise the price of skipping them.

## What I'm not sure about

**My test was tiny.** One agent, one model, four runs, on a project with one tool. It's a story, not a statistic.

**Many of these numbers come from companies that sell docs or search tools.** Fern, GitBook, Mintlify, DeveloperHub and Ahrefs all do, and Microsoft was studying its own docs. I'm not neutral either: Plico, remark-prompt and rehype-code-group are mine.

**"Agent" isn't one reader.** Coding agents and chat assistants behave differently, and both keep changing. Which ones ask for Markdown may be different by the time you read this.

**I don't know if dates and versions help agents.** No study I read tested that. They'd help me, so I'm adding them.

The agent in this story did its job. It read the code, doubted the test and added the approval. The page it could have trusted was the one I wrote, and I was sure it was right. So don't only ask whether an agent can read your docs. Ask what happens if it believes them.

> **Agent's log.** Refunds now wait for approval. I checked twice. See you tomorrow. I won't remember you.

## Try it tomorrow: make your docs agent-friendly

- Ask for one of your pages with `curl -H "Accept: text/markdown" <url>`. If you can't find the next page from what comes back, link the index from every page.
- Guess three addresses for your most used feature. Redirect the ones that fail.
- Pick one fact that could be wrong quietly, like a default or a limit. Find every page that mentions it, and keep it in one.
- Take one how-to, skip the important step, and run its check. If it still passes, fix the check.

```prompt title="Audit your docs as an agent" open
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

## Sources

Everything behind this post, in one place:

- Fern, [State of docs](https://buildwithfern.com/post/state-of-docs) (2026): agent traffic on the same 90 sites
- Evil Martians, [Which AI actually reads your site](https://evilmartians.com/chronicles/which-ai-actually-reads-your-site-two-months-of-llm-traffic-measured) (2026): Markdown requests by client
- Ahrefs, [We analyzed 137K sites: 97% of llms.txt files never get read](https://ahrefs.com/blog/llmstxt-study/) (June 2026)
- Mintlify, [llms.txt agent benchmark](https://www.mintlify.com/blog/llms-txt-agent-benchmark) (2026)
- DeveloperHub, [AI docs report 2026](https://developerhub.io/reports/ai-docs-report-2026): fetches for pages that don't exist
- llmstxt.org, [The /llms.txt file](https://llmstxt.org): what the file is for
- Claude Code docs, [Tools reference](https://code.claude.com/docs/en/tools-reference): how it reads web pages
- GitBook, [Docs defect experiment](https://www.gitbook.com/research/docs-defect-experiment) (October 2026)
- Microsoft, [Do inconsistent docs hurt AI coding agents?](https://developer.microsoft.com/blog/do-inconsistent-docs-hurt-ai-coding-agents/) (November 2026)
- Docs I tested on 27 December 2026: [Claude Code](https://code.claude.com/docs), [Cloudflare](https://developers.cloudflare.com), [Expo](https://docs.expo.dev), [Kubernetes](https://kubernetes.io/docs), [Next.js](https://nextjs.org/docs), [Stripe](https://docs.stripe.com/refunds), [Vercel](https://vercel.com/docs), [Plico](https://plico.sohab.dev/docs), [rehype-code-group](https://rehype-code-group.sohab.dev) and [remark-prompt](https://remark-prompt.sohab.dev/docs/). I looked at a page or two on each, not the whole site.
- npm, [download count for rehype-code-group](https://api.npmjs.org/downloads/point/2026-11-27:2026-12-26/rehype-code-group), 27 November to 26 December 2026: 41,904
- The Plico changes: [the docs fix](https://github.com/ITZSHOAIB/plico/pull/282) and [the new check](https://github.com/ITZSHOAIB/plico/pull/283)
