---
title: Give AI a small job
description: A practical way for skeptical developers to try AI across the software development lifecycle and see where it earns its place.
published: 2026-11-25
tags: [ai-agents, software-development]
projects: [Plico]
draft: true
---

An agent takes thirty seconds to write a patch. You spend twenty minutes figuring out whether it understood the problem. Then a teammate spends another twenty reviewing it. Which of those numbers ends up in the demo?

If that sounds familiar, I get why another pitch for AI in software development feels like more work. Review takes time. Being asked to ship more because typing got cheaper is a real concern. And if someone uses a coding demo to tell you what your job is worth, a better prompt won't fix that conversation.

I'd still give AI another shot. Start with a question you already need to answer and a way to check the answer. You can do that before an agent ever touches your code.

## Follow one change through

Say you're adding a retry to a webhook job that occasionally times out. Sounds simple, until you ask what happens if the receiver processed the webhook and the response got lost.

- **Planning.** Give the agent the ticket and ask it to find where the job decides to retry and where it gets its idempotency key. Ask for file references. Read those two spots yourself. Now you have something concrete to discuss before you change the retry policy.
- **Implementation and testing.** Have it draft a regression test for the lost-response case. Run the test against the current code and check why it fails. A test that fails because the mock is wrong tells you very little about duplicate delivery.
- **Review.** Ask it to trace whether the retry reuses the original key. Make it point to the call site. If the answer depends on what the receiving service does with that key, check the receiving service's contract.
- **Release.** Have it draft a short note with the dashboard signals to watch and the conditions for rolling back. Check that those signals exist and that rollback actually stops the new retries.

You can try one of these on your next ticket. The useful starting point is whichever step you already find yourself putting off.

## Count the time you spend checking

In an early-2025 randomized study, METR found that 16 experienced open-source developers took 19% longer on tasks in their own repositories when AI tools were allowed. The developers thought the tools had sped them up. METR's February 2026 follow-up suggested the tools might be helping more by then, but the researchers said changes in who participated and trouble measuring time made the size of the effect hard to estimate. [Original study](https://metr.org/blog/2025-07-10-early-2025-ai-experienced-os-dev-study/) · [METR follow-up](https://metr.org/blog/2026-02-24-uplift-update/)

That gap between how fast the work feels and how long it takes is worth paying attention to. On a few similar tickets, jot down how long you spend getting to something you'd send for review. Include the time you spend prompting, reading the diff and cleaning up. Then see what reviewers had to send back. If the agent saved you ten minutes by handing ten minutes of work to someone else, count both. If it surfaced the lost-response case before anyone wrote a patch, count that too.

In Plico, my agent instructions spell out the build order and `pnpm check` gives the agent feedback it can act on before I read the diff. If it tries to typecheck before building the packages, it can trip over missing build outputs. Writing down the order and giving the agent a check it can run makes the next attempt easier to verify. [More on harness engineering](/blog/harness-engineering)

That's the kind of adoption I'd like to see more of. Pick one part of the next ticket where you could use a second pair of eyes. Give the agent that job, check what it comes back with, and decide whether you'd ask it again.
