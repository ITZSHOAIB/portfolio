---
title: Intent routing isn't a multi-agent architecture
description: Why one-way intent routers break on ambiguous and multi-intent messages, why a job queue doesn't fix it, and what to build instead.
published: 2026-11-29
tags: [ai-agents, multi-agent]
projects: [Plico]
cover: /images/blog/intent-routing-isnt-multi-agent.jpg
coverAnimated: /images/blog/intent-routing/cover.webp
coverCard: /images/blog/intent-routing/cover.card.webp
---

In early 2025 I worked on an internal assistant built the way many tutorials showed at the time. A router read each message and decided its intent. A graph sent the message to one specialist agent. The specialist answered, and the router never heard back.

It demoed well. Then real colleagues started using it.

The router prompt kept growing. One intent looked too much like two others, so we added examples, then rules, then a "clarify" route that asked the user what they meant. Traces and evals kept finding the same three things: the wrong agent, half an answer, and no way back.

(This is a composite. The shape and the failures are real; the details are changed.)

## The pattern

Here's the shape, and you've probably seen it:

1. A message comes in.
2. A router, usually an LLM with structured output and a short card per agent, picks one intent.
3. A conditional edge sends the message to that intent's specialist.
4. The specialist replies to the user. The run ends.

It's easy to see why it's popular. Each specialist gets a small, focused prompt. The diagram fits on a slide. It looks like a team.

It isn't one.

## A router is a classifier

Anthropic's "Building effective agents" describes this pattern well: "Routing classifies an input and directs it to a specialized followup task." The same post sorts it under workflows, not agents: "Workflows are systems where LLMs and tools are orchestrated through predefined code paths."

That's exactly what a one-way router is: a predefined code path, with an LLM choosing the branch. The specialists never work together, never see each other's results and never report back. There's one model decision at the front and some single agents behind it.

That's fine, as long as you know that's what you built. The trouble starts when a classifier is asked to do an orchestrator's job.

## Where it breaks

The problem isn't that the classifier is bad. It's that it gets **one guess, made before any work is done, and nothing ever checks it.**

It showed first in messages that asked for two things. "I'm moving to the payments team on Monday. What do I need to do, and can you get me into their Jira?" That's an onboarding question and an access request. A router returns one label, so one half gets answered. A 2026 DoorDash case study on query intent puts the limit bluntly: "Traditional classifiers force a winner-takes-all assignment." Their fix was to have the model emit "an ordered multi-intent set" instead of a single label. Notice what that is: a list of jobs. Now something has to work through the list.

The other failures have the same root:

- **Ambiguous requests.** "I can't get into the finance dashboard." A broken login, or a missing permission? The router has to pick before anyone has looked.
- **The conversation moves.** Turn three asks about something the chosen specialist doesn't own. It refuses, or guesses, or you route again and lose what the first agent learned.
- **Mistakes are final.** If the specialist fails, nobody is left to try another way.
- **Nobody checks the answer.** No step looks at the reply before the user does.

## What we tried

First, we made the router better. More few-shot examples, a confidence threshold, a clarify route that asked the user, rules ahead of the LLM with agent cards, structured output so the graph could pick the next node reliably. Each one made the router better at choosing. None of them let the system change its mind. The clarify route just moved the work to the user, and every edge case we fixed for one intent added weight to a prompt that every other intent shared.

Then, for messages with more than one intent, we built the list. The router emitted a list of jobs, one per agent, and a small processor worked through it: send the first job to its agent, take control back when the agent finishes, send the next, and end when the list is empty.

It fixed the half answers, and it came closest of anything we tried. Control did come back after every job, which looks like a loop. But all that came back was "done". The list was fixed when the message arrived. If the first job's result changed what the second should do, or showed that it had failed, nothing could rewrite the list. It was a loop over a plan made in advance, and nobody looked at a result before running the next job.

::figure router-vs-loop

Every fix improved the plan made at the start. None of them let the system look at what happened and make a new one.

It wasn't the framework's fault, either. Graph frameworks such as LangGraph run a supervisor loop just as happily as a one-way graph. We chose the one-way graph. The design was the problem.

## Keep the loop

What replaced it was a loop. One main agent owns the conversation. Specialists are tools: the agent calls one, gets the result back, and decides what to do next. Routing doesn't go away. It becomes a decision the agent can make again at every step.

OpenAI's Agents SDK docs draw the same line. Use agents as tools "when the main agent should stay responsible for the final answer and call specialists as helpers." Handoffs are "the clearest fit when a specialist should own the next response rather than merely helping behind the scenes." The one-way router quietly makes the second choice for every message, including the ones that need the first.

With the loop, the two-intent message becomes two calls and one reply. Unlike our queue, the agent reads each result before it picks the next call. The dashboard request becomes a check, and then the right call. When a specialist fails, the main agent sees the error and tries something else. When it's unsure, it can validate its own answer before sending it. That last part matters more than it sounds: a loop gives the model room to make a mistake and fix it.

One honest caveat. LangChain benchmarked a supervisor against a swarm in 2025 and found "the swarm architecture slightly outperforms supervisor architecture across the board." The cause was the "translation" the supervisor does, because "the sub agents cannot respond to the user directly." The supervisor also used more tokens. That's worth taking seriously, but notice that neither design was a one-way router: in their swarm, each agent "can hand-off any other agent in the group." The lesson I take is narrower. Don't make your main agent paraphrase. Have specialists return structured results it can pass on, not prose it has to retell.

::figure structured-results

## "Isn't a loop slower?"

Yes. A loop makes more model calls than one classification does. But what users notice isn't the total time. It's the wait with nothing on screen.

A good harness shows the work as it happens: "Checking your access…", "Reading the onboarding policy…". The main agent can start answering with what it already knows. Where your harness supports it, subagents can keep working in the background while the conversation goes on. Built like that, the loop feels faster than a router that goes quiet and then answers the wrong question.

Cost is the fair worry. Cap how many times an agent can delegate, reject cycles such as `a → b → a` before anything runs, and log every child call so you can see where the tokens went.

## In Plico

[Plico](https://plico.sohab.dev), the agent app kit I'm building, uses this model for multi-agent projects. A subagent is a Markdown file in `agents/`:

```md title="agents/access.md"
---
description: Checks what a person can access and requests missing access.
tools: [check_access, request_access]
---

# Access

Check the person's roles for the system you were asked about. Request access only when they ask.
```

The main agent lists the subagents it may call:

```md title="agent.md"
---
agents: [access, onboarding]
tools: []
---

# Internal assistant

Answer every part of the request. Use `access` for anything about permissions and
`onboarding` for team moves and first-week steps. Give each one a single clear task.
```

Each listed subagent becomes a tool, `delegate_access` and `delegate_onboarding`. The subagent runs its own loop with its own instructions and tools, and its answer comes back as the tool result. When it fails, the main agent gets a tool error and can recover. That recovery is exactly what the one-way router never had.

The guardrails from the last section are built in. `maxDelegations` caps how many times each agent can delegate in a run (8 by default). Validation rejects unknown agents and cycles. A subagent can declare an `output` schema, so it returns data instead of prose. Every delegation is a child run with its own events. If a subagent's tool needs approval, the request shows up on the root run too, so a person approves it in one place.

Here's the two-intent message as a scripted run in Plico Studio. Two child runs sit under the main one, and the timeline shows control going out and coming back twice before the single reply:

![Plico Studio showing a completed run with two child runs, onboarding and access. The timeline lists tool.call delegate_onboarding, agent.called, agent.returned and tool.result, then the same four events for delegate_access, then one assistant.output that answers both parts.](/images/blog/intent-routing/studio-child-runs.png "Each delegation is a child run, and its result comes back to the main agent.")

Plico doesn't do handoffs or parallel subagents yet. Its docs say so, and for this post that's fine: the point is control coming back.

## When routing is still right

Anthropic's condition is the right test: routing works "where there are distinct categories that are better handled separately, and where classification can be handled accurately." Sorting tickets into team queues, or sending easy questions to a cheaper model, fits that. So does anything single-turn, where a wrong guess costs little.

When it fits, consider whether you need an LLM at all. A form field or a keyword rule is cheaper and never hallucinates. And when you do need judgment, put the router inside the loop as one more tool, so its guess can be checked.

## Try it tomorrow

- Pull 20 real messages from your logs. Count how many need two specialists, or a second look.
- For each specialist, ask what happens when it can't do the job. If the answer is "the user starts again", you have a one-way router.
- Look at your router prompt's history. If most changes are fixes for one intent leaking into another, the prompt isn't the problem.

```prompt title="Audit your router" open
Read the routing code and prompts in this repository. Draw the path a message takes from input to reply, and tell me whether control ever returns to a coordinating agent. Then take these three messages and trace each one: an ambiguous one ("I can't get into the finance dashboard"), one with two intents ("I'm moving to the payments team on Monday. What do I need to do, and can you get me into their Jira?") and one that changes topic on the second turn. For each, say which agent handles it, what gets dropped, and what would recover. Suggest the smallest change that gives control back, but don't edit anything yet.
```

## Sources

- Erik Schluntz and Barry Zhang, [Building effective agents](https://www.anthropic.com/research/building-effective-agents), Anthropic (December 2024)
- OpenAI, [Orchestration and handoffs](https://developers.openai.com/api/docs/guides/agents/orchestration), OpenAI API docs
- Will Fu-Hinthorn, [Benchmarking Multi-Agent Architectures](https://www.langchain.com/blog/benchmarking-multi-agent-architectures), LangChain (June 2025)
- Emmanuel Aboah Boateng, Kyle MacDonald, Akshad Viswanathan and Sudeep Das, [Agentic Multi-Source Grounding for Enhanced Query Intent Understanding: A DoorDash Case Study](https://arxiv.org/abs/2603.01486), SIGIR 2026 (March 2026)
- Plico, [Multi-agent: subagents and workflows](https://plico.sohab.dev/docs/multi-agent)
