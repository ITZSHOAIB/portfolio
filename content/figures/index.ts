import type { Component } from "svelte";
import type { FigureMeta } from "$lib/content/figures";
import HarnessAnatomy from "./HarnessAnatomy.svelte";
import LayoutChange from "./LayoutChange.svelte";
import RatchetLoop from "./RatchetLoop.svelte";
import RouterVsLoop from "./RouterVsLoop.svelte";
import StructuredResults from "./StructuredResults.svelte";

// Figures a post can place with `::figure <id>` on a line of its own.
// An unknown id fails the build. Each figure needs a component and a caption
// plus a text description (used where components cannot run: feeds, .md, MCP).

export const figureComponents: Record<string, Component> = {
  "harness-anatomy": HarnessAnatomy,
  "ratchet-loop": RatchetLoop,
  "layout-change": LayoutChange,
  "router-vs-loop": RouterVsLoop,
  "structured-results": StructuredResults,
};

export const figures: Record<string, FigureMeta> = {
  "harness-anatomy": {
    caption: "The six parts of a harness, after LangChain and Addy Osmani.",
    description:
      "A model sits in the middle of a harness made of six parts: instructions (system prompts, AGENTS.md, CLAUDE.md, skill files), tools (tools, skills, MCP servers and their descriptions), bundled infrastructure (filesystem, sandbox, browser), orchestration (subagent spawning, handoffs, model routing), hooks and middleware (compaction, continuation, lint checks) and observability (logs, traces, cost and latency metering). The first five come from LangChain; observability is Addy Osmani's addition.",
  },
  "ratchet-loop": {
    caption: "The ratchet: every repeated mistake ends as a file, and the file runs every time.",
    description:
      "A loop with four steps. 1. Spot a mistake the agent repeats. 2. Decide whether it needs a guide (the agent didn't know) or a sensor (nothing told it that it was wrong). 3. Fix it in a file: an AGENTS.md line, a script, a test or a lint rule. 4. The check runs on every future change, so the mistake does not come back. Then the loop starts again with the next mistake.",
  },
  "layout-change": {
    caption: "The same change in both layouts: five files either way, in five folders or in one.",
    description:
      "A request to add discount codes to checkout touches five files: a controller, a service, a repository, a schema and a test. In a layered tree they sit in five folders (controllers, services, repositories, schemas, tests), each mixed in with other features' files. In a feature tree they sit together in one checkout folder, next to the cart and billing folders.",
  },
  "router-vs-loop": {
    caption: "A one-way router is a waiter who sends your whole order to one station. A loop is a head chef at the pass.",
    description:
      "Two kitchens, each with your table, a pass and three stations: grill, salad and pastry. You order two dishes, a steak and a salad, like a message with two intents. The waiter (the router) reads the ticket, picks one station and sends the whole ticket to the grill. Nobody tells the salad station. The steak goes straight to your table, the waiter never checks back, and the salad never comes: one guess, made before any cooking. The head chef at the pass (the main agent) reads the whole ticket, calls the grill, and the steak comes back to the pass. Then the chef calls the salad station, and the salad comes back to the pass too. Both plates go out together, because every call came back to the chef.",
  },
  "structured-results": {
    caption: "Shouted results get retold and lose details. A note on the plate arrives as written.",
    description:
      "Two kitchens send you a salad with a detail that matters: the nuts were swapped for seeds. Shouted, then retold: the salad station shouts \"swapped nuts for seeds!\", the salad reaches the pass, and the head chef retells it as \"here's your salad\". The detail is lost and you have to ask whether it has nuts. Written on the plate: the station puts a \"no nuts\" note on the plate, the note travels with the plate through the pass, and the chef passes it on as it is. Every detail arrives because nothing was retold. In agent terms, a prose result gets paraphrased by the main agent; a structured output keeps its fields.",
  },
};
