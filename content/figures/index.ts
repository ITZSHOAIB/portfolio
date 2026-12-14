import type { Component } from "svelte";
import type { FigureMeta } from "$lib/content/figures";
import HarnessAnatomy from "./HarnessAnatomy.svelte";
import LayoutChange from "./LayoutChange.svelte";
import RatchetLoop from "./RatchetLoop.svelte";
import RouterVsLoop from "./RouterVsLoop.svelte";
import StructuredResults from "./StructuredResults.svelte";
import InteriorContractor from "./InteriorContractor.svelte";

// Figures a post can place with `::figure <id>` on a line of its own.
// An unknown id fails the build. Each figure needs a component and a caption
// plus a text description (used where components cannot run: feeds, .md, MCP).
// Diagrams use the site's colour tokens and follow the theme; drawn scenes set `dark: true`.

export const figureComponents: Record<string, Component> = {
  "harness-anatomy": HarnessAnatomy,
  "ratchet-loop": RatchetLoop,
  "layout-change": LayoutChange,
  "router-vs-loop": RouterVsLoop,
  "structured-results": StructuredResults,
  "interior-contractor": InteriorContractor,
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
    dark: true,
    caption: "The same order three ways. The waiter guesses one station. The ticket rail runs every ticket but never checks a plate. The head chef checks every plate at the pass.",
    description:
      "One kitchen with your table, a pass and three stations: grill, salad and pastry. You order a steak and a salad, like a message with two intents. It plays out three times. 1. The waiter (a router) picks one station and sends the whole ticket to the grill. The steak goes straight to your table and the salad never comes: one guess, made before any cooking. 2. The ticket rail (a job queue) gives each dish its own ticket and sends them one at a time. The steak burns, the grill calls it done, and it comes back to the rail, where nobody looks at it. It goes out, the rail sends the salad ticket, and both dishes arrive with the steak burnt: every job ran, but no result was checked. 3. The head chef at the pass (the main agent in a loop) calls the grill, sees the burnt steak at the pass before you do, and has it re-fired. Then the chef calls the salad station. Both plates go out and both are right, because every result came back to the chef.",
  },
  "structured-results": {
    dark: true,
    caption: "Shouted results get retold and lose details. A note on the plate arrives as written.",
    description:
      "Two kitchens send you a salad with a detail that matters: the nuts were swapped for seeds. Shouted, then retold: the salad station shouts \"swapped nuts for seeds!\", the salad reaches the pass, and the head chef retells it as \"here's your salad\". The detail is lost and you have to ask whether it has nuts. Written on the plate: the station puts a \"no nuts\" note on the plate, the note travels with the plate through the pass, and the chef passes it on as it is. Every detail arrives because nothing was retold. In agent terms, a prose result gets paraphrased by the main agent; a structured output keeps its fields.",
  },
  "interior-contractor": {
    dark: true,
    caption: "A contractor fits out a house through four trades. Each trade sees only its work order, every result comes back to the contractor, and a \"can't\" changes the plan.",
    description:
      "A client, a contractor with a four-step plan (wiring, sink in the island, paint, island) and a house with a living room, a bare brick wall and a kitchen. The client asks for the brick wall to be kept bare, and the contractor turns the request into the plan. None of the trades ever hears the client. Each job takes two steps: a work order travels from the contractor to a trade, then the trade's result travels back to the contractor and lands under the plan, which updates. 1. The electrician gets \"outlets · brick bare\" and returns \"done: 6 outlets\"; wiring is ticked. 2. The plumber gets \"sink in the island\" and returns \"no drain there\", shown in red; the plan row is crossed out. The contractor reads it, rewrites the row as \"sink on wall\" and sends a new order, and the plumber returns \"done: sink in\". 3. The painter gets \"paint · brick bare\" and returns \"done: painted\". 4. The carpenter gets \"island, no sink\" and returns \"done: island\". The client says \"perfect\". In agent terms, the contractor is the main agent, each trade is a subagent, a work order is the task (the subagent never sees the conversation, so the brick wall has to be written on the order), and each call back is a tool result, including the failure that changed the plan.",
  },
};
