---
title: Your subagent is a tool call
description: Every major agent framework now models a subagent as a tool call. Why that design won, and the four parts of it that are actually hard.
published: 2026-12-06
tags: [ai-agents, multi-agent]
projects: [Plico]
cover: /images/blog/your-subagent-is-a-tool-call.jpg
coverAnimated: /images/blog/your-subagent-is-a-tool-call/cover.webp
coverCard: /images/blog/your-subagent-is-a-tool-call/cover.card.webp
---

[Intent routing isn't a multi-agent architecture](/blog/intent-routing-isnt-multi-agent) ended with a main agent in a loop, calling specialists as tools. The next question is always the same: how do you build that?

You'd expect a new runtime, with agents passing messages on a bus, a planner, maybe a graph. Look at what the frameworks actually shipped and you find something much smaller. A subagent is a tool. The main agent calls it with a task, the subagent runs its own loop, and the answer comes back as the tool result.

Think of an interior contractor fitting out a new house. The contractor talks to the client and owns the plan. The electrician, the plumber and the painter each get a work order, do the job, and call back. None of them ever talks to the client, and the contractor reads every call before sending the next order.

::figure interior-contractor

That part is settled. What's left, and what this post is about, is designing that one tool call well.

## Everyone landed in the same place

Five frameworks, built by different teams, now describe the same design:

- **Claude Code.** "Subagents are Markdown files with YAML frontmatter." Each one "runs in its own context window", and "Claude uses each subagent's description to decide when to delegate tasks."
- **Mastra** moved off its agent networks: "`.network()` is deprecated and will be removed in a future release." Its replacement is a supervisor agent with subagents, and "the supervisor uses these descriptions to decide which agent to delegate to."
- **Vercel's AI SDK**: "The parent delegates work via a tool, and the subagent executes autonomously before returning a result."
- **LangChain's Deep Agents** gives the main agent a `task()` tool. The point is that "the main agent receives only the final result, not the dozens of tool calls that produced it."
- **OpenAI's Agents SDK** has agents as tools, where the main agent stays in charge of the answer. [Intent routing isn't a multi-agent architecture](/blog/intent-routing-isnt-multi-agent) quoted their docs on when to choose it.

Notice what the list shares. A subagent has a name, a description the model reads to decide when to call it, and one input. That's a tool definition.

There's one honest counterpoint. Google's ADK 2.0 went the other way, to a workflow runtime where "transitions are evaluated programmatically in code" instead of by a model. On their own benchmark it used about half the tokens of a plain agent, with the note that the numbers are "illustrative" and used mock API responses. That's a fair result, and it's about a different problem: when you already know the order of the steps, don't pay a model to rediscover it. I'll come back to that at the end.

## Why Plico made it a tool call

[Plico](https://plico.sohab.dev), the agent app kit I'm building, made delegation a tool call from the first design. There was no earlier version to replace, and the reasons were plain:

- **One loop to reason about.** The engine already ran a ReAct loop: call the model, run tools, feed results back. A delegation is one more tool call in that loop, so nothing about the loop changes.
- **The plumbing already existed.** Tool calls were already validated, recorded as events, counted against step limits and replayed when a run resumed. A delegate tool goes through the same path.
- **The field had tested it.** Plico's decision record names Claude Code subagents, Mastra supervisor agents and OpenAI agents-as-tools as the model to match.
- **It's easy to write.** A subagent is a Markdown file in `agents/`. Its frontmatter takes the same fields as `agent.md`: a description, its tools, a model, an output schema.

The record also says what it chose against: making supervision a mode of a workflow. That "makes workflows a prerequisite", and a user who only writes agents should still get multi-agent behaviour.

So the design was easy. Then came the four parts that weren't.

## 1. What the child sees

A tool call has one input. In Plico, every `delegate_<id>` tool takes the same shape:

```json title="the delegate tool's input schema"
{
  "type": "object",
  "properties": {
    "task": {
      "type": "string",
      "minLength": 1,
      "description": "Everything the subagent needs: it does not see this conversation. Reference artifacts by path."
    }
  },
  "required": ["task"],
  "additionalProperties": false
}
```

That description is the most important sentence in the feature. The subagent sees its own instructions, its skills and the task. It never sees the parent's messages. If the user said "leave the brick wall alone" three turns ago, and the main agent doesn't write it into the task, the subagent never hears it.


That's a choice, not a limit we couldn't fix. The other option is a forked context, where the child starts with the parent's conversation. Deep Agents offers both, with isolated as the default. The cost is real: an isolated child may redo reading the parent already did. We kept isolation for three reasons. The child's context stays small. Its behaviour depends on one string you can read in the trace. And a task that's too vague to work alone is a bug you can see, not one hidden in a shared history.

Two things make isolation livable. The tool description tells the model what to write, because the model reads tool descriptions and nothing else about the tool. And children share the run's artifact workspace, so the task can say "review `drafts/reply.md`" instead of pasting the file in.

## 2. What comes back

A tool returns a value, so the next question is which one. A Plico delegation returns one of two shapes:

```json
{ "output": "The network team owns the VPN.", "structuredOutput": { "owner": "network team", "sure": true } }
```

```json
{ "error": "No ticket mentions a system called vpn-legacy." }
```

The second one matters more. When a subagent fails, its error reaches the main agent as a tool error, not as an exception that ends the run. The main agent reads it and does what it does with any failed tool: tries again with a better task, asks another subagent, or tells the user what it couldn't do. That's the recovery a one-way router never had, and it cost nothing to build, because the loop already handled tool errors.

The first shape is for a problem from [Intent routing isn't a multi-agent architecture](/blog/intent-routing-isnt-multi-agent): a main agent that retells a subagent's prose loses details. A subagent can declare an `output` schema in its frontmatter:

```md title="agents/researcher.md"
---
description: Finds who owns a system and how sure that is. Give it the system's name.
tools: [search_tickets]
output:
  type: object
  additionalProperties: false
  required: [owner, sure]
  properties:
    owner: { type: string }
    sure: { type: boolean }
---

# Researcher

Find the team that owns the system you were given. Set `sure` to false unless a ticket says so.
```

The child must then finish with JSON that matches. If it can't, the child fails, and the main agent gets an error instead of a value it would have had to guess about. Either way, `{ owner, sure }` reaches the main agent as data, so `sure: false` can't be smoothed into a confident sentence.

## 3. Runaway delegation

A model with a tool will sometimes call it in a loop. With a delegate tool, every call is a whole agent run, so the loop gets expensive fast.

Plico stops it in two places. Before a run starts, validation reads the `agents:` lists as a graph and rejects cycles such as `a → b → a`, and any `delegate_<id>` name that collides with a project tool. Since the graph can't loop, delegation can't recurse, and there's no runtime depth limit to tune.

During a run, `maxDelegations` caps how many times each agent may delegate, 8 by default. The cap doesn't throw. The next call returns a tool result:

```json
{ "error": "Delegation budget reached: main may delegate 8 times per run. Answer with what you have." }
```

The last sentence is there on purpose. A budget that crashes the run throws away everything the subagents found. A budget that comes back as a tool result lets the main agent stop and answer with what it has, which is what a person would do.

## 4. One run, not a pile of runs

A delegation is a whole agent run inside a tool call. Someone has to watch it, approve its risky tools and pay for its tokens. This is where most of the work went.

**Every child is a run with its own events.** Its ID extends the parent's: `run-1.d0-0` is the first delegation in the first model turn. Its `run.started` event records `agentId`, `parentRunId` and `rootRunId`. Studio links each child from its parent, and `plico events run-1.d0-0` reads one directly.

**The parent's stream stays readable.** The parent doesn't get the child's every model call. It records `agent.called`, with the task, and `agent.returned`, with the status, the output and the child's token usage. To see inside a child, you open the child. That keeps a supervisor's timeline about the supervisor's decisions.

**Approvals go to the top.** Some events can't stay inside the child. If a subagent calls a tool that needs a person's approval, the child records `approval.requested`, and Plico copies it to every run above it, up to the root. The root waits too. Whoever is watching the root sees the request and can decide it there, without knowing which child asked. `plico readiness` also warns when a subagent has no `tools` list and so inherits a tool that needs approval, because that's usually an accident.

**Tokens add up the tree.** `agent.returned` carries the child's tokens, its own children included, so the root's events add up to the whole run. Plico counts tokens, not money: there's no cost field, and a host that wants a total sums those events.

**It all resumes as one.** A child runs inside its root's durable run, and its steps are recorded under its own prefix, like `d0-1/model:0`. When a run waits for an approval and resumes the next day, it replays into the same child at the same step.

That last choice has a price, and the decision record names it: a child can't be cancelled or retried on its own, or run on another worker. Cancelling the root cancels every child, and cancelling a child directly is refused with a message that names the root. For one supervisor calling subagents in turn, that's the right trade. It's also why Plico doesn't run subagents in parallel yet. That needs children the engine can schedule and join on their own, and the record says it gets its own decision when there's a need for it.

## Where a tool call stops being enough

The design covers a lot: a main agent that delegates, checks results and recovers. It doesn't cover everything, and Plico's docs list what's missing: handing the conversation to another agent, running subagents in parallel, and giving a child the parent's conversation.

It also isn't the right shape when you know the order. "Draft, review, revise until approved" doesn't need a model to decide each step. That's ADK's point, and it's why Plico has workflows: a TypeScript file that calls agents with plain `await`, `if` and `for`. Each `agent()` call is a child run, with the same events, approvals and token counts as a delegation. A supervisor is for when the next step depends on what just happened. A workflow is for when it doesn't.

## Try it tomorrow

- Read your subagents' tool descriptions as if you were the model. Each one should say when to call it and what the task must contain.
- Ask a subagent to do a job using only the task string your main agent sent it. If it can't, the bug is in the task, not the subagent.
- Make one subagent fail on purpose. Check that the main agent sees a tool error and recovers, and that the run doesn't just end.

```prompt title="Audit your delegation" open
Find every place in this repository where one agent calls another. For each one, show me exactly what the called agent receives (its instructions, its input, and any conversation history), what it returns to the caller, and what happens when it fails or runs too long. Then answer three questions: can a delegation loop forever, does an approval inside a subagent reach a person, and are the subagent's tokens counted in the caller's total? Suggest the smallest change for each "no", but don't edit anything yet.
```

## Sources

- Anthropic, [Create custom subagents](https://code.claude.com/docs/en/sub-agents), Claude Code docs
- Mastra, [Migrate from `.network()` to supervisor agents](https://mastra.ai/guides/migrations/network-to-supervisor)
- Vercel, [Subagents](https://ai-sdk.dev/docs/agents/subagents), AI SDK docs
- LangChain, [Subagents](https://docs.langchain.com/oss/python/deepagents/subagents), Deep Agents docs
- OpenAI, [Orchestration and handoffs](https://developers.openai.com/api/docs/guides/agents/orchestration), OpenAI API docs
- Google, [Why we built ADK 2.0](https://developers.googleblog.com/en/why-we-built-adk-20/), Google Developers Blog (July 2026)
- Plico, [Multi-agent: subagents and workflows](https://plico.sohab.dev/docs/multi-agent) and [Structured output](https://plico.sohab.dev/docs/structured-output)
