<script lang="ts">
  import { onMount } from "svelte";
  import KitchenScene from "./parts/KitchenScene.svelte";
  import { stepThrough, type Actor, type Frame, type Stepper } from "./parts/kitchen";

  let { paused = false, stepper = { step: 0, total: 0 } }: { paused?: boolean; stepper?: Stepper } = $props();

  // One contractor fits out a new house with four trades. Each trade gets a work order and
  // nothing else, every result goes back to the contractor, and a "can't" changes the plan.
  // The people and work orders run on the kitchen engine; the house is drawn below and
  // fills in as the jobs come back.
  const LIVING = 200;
  const KITCHEN = 255;
  const DESK = { x: 90, y: 132 };
  const at = (x: number) => ({ x, y: 140, hidden: false });
  const worker = (icon: Actor["icon"], label: string, x: number): Actor => ({ kind: "person", look: "hardhat", icon, label, x, y: 188, hidden: true });
  const order = (text: string): Actor => ({ kind: "tag", text, ...DESK, hidden: true });

  const cast: Record<string, Actor> = {
    client: { kind: "person", look: "diner", x: 28, y: 188, label: "client" },
    boss: { kind: "person", look: "hardhat", x: 90, y: 188, label: "contractor" },
    electrician: worker("wiring", "electrician", LIVING),
    plumber: worker("pipes", "plumber", KITCHEN),
    painter: worker("paint", "painter", LIVING),
    carpenter: worker("chair", "carpenter", KITCHEN),
    o1: order("wire it, not brick"),
    o2: order("sink in island"),
    o3: order("sink on wall"),
    o4: order("paint, not brick"),
    o5: order("island, no sink"),
  };
  const say = (x: number, text: string, tone?: "bad" | "good") => ({ x, y: 148, text, tone });

  const frames: Frame[] = [
    { say: "The client tells the contractor what they want: a kitchen and a living room, with the brick wall left bare.", set: { boss: { tone: "lit" } }, bubbles: [say(28, "keep the brick wall")] },
    { say: "The contractor turns it into a plan. None of the trades will ever hear the client.", set: { boss: { tone: "lit" } } },
    { say: "Work order 1 goes to the electrician. It's all they know about the job.", set: { o1: at(LIVING), electrician: { hidden: false } } },
    { say: "The electrician wires the house and reports back.", set: { o1: { hidden: true } }, bubbles: [say(LIVING, "done: 6 outlets")] },
    { say: "The result goes back to the contractor, who ticks it off and picks the next job.", set: { electrician: { hidden: true }, boss: { tone: "lit" } } },
    { say: "Work order 2: put the sink in the island.", set: { o2: at(KITCHEN), plumber: { hidden: false } } },
    { say: "✗ There's no drain under the island, so the plumber calls back.", tone: "bad", set: { o2: { hidden: true }, plumber: { tone: "bad" } }, bubbles: [say(KITCHEN, "no drain there!", "bad")] },
    { say: "That call is just another result. The contractor changes the plan and writes a new order.", set: { o3: at(KITCHEN), boss: { tone: "lit" } }, bubbles: [say(90, "on the wall, then")] },
    { say: "The plumber fits the sink on the wall.", set: { o3: { hidden: true }, plumber: { hidden: true } } },
    { say: "Work order 3: paint every wall except the brick.", set: { o4: at(LIVING), painter: { hidden: false } } },
    { say: "The painter does exactly that, and reports back.", set: { o4: { hidden: true }, painter: { hidden: true } } },
    { say: "Work order 4: build the island, with no sink cut-out.", set: { o5: at(KITCHEN), carpenter: { hidden: false } } },
    { say: "The carpenter builds it, and the last job is ticked off.", set: { o5: { hidden: true }, carpenter: { hidden: true } } },
    { say: "✓ The client walks into a finished house. Every result went through the contractor, who changed the plan when one failed.", tone: "good", set: { client: { tone: "good" } }, bubbles: [say(28, "perfect", "good")] },
  ];

  // What the house and the plan show at each step.
  type Row = { text: string; state: "todo" | "now" | "done" | "failed" };
  const plan = (i: number): Row[] => [
    { text: "1 wiring", state: i >= 4 ? "done" : i >= 2 ? "now" : "todo" },
    { text: i >= 7 ? "2 sink on wall" : "2 sink in island", state: i >= 8 ? "done" : i === 6 ? "failed" : i >= 5 ? "now" : "todo" },
    { text: "3 paint", state: i >= 10 ? "done" : i >= 9 ? "now" : "todo" },
    { text: "4 island", state: i >= 12 ? "done" : i >= 11 ? "now" : "todo" },
  ];
  const MARK = { todo: "", now: "›", done: "✓", failed: "✗" };

  let still = $state(false);
  let root: HTMLDivElement;

  onMount(() => {
    const stop = stepThrough(root, stepper, frames.length, 1900, () => paused);
    still = !stop;
    return stop ?? undefined;
  });
</script>

{#snippet house(i: number)}
  <defs>
    <pattern id="ic-brick" width="10" height="6" patternUnits="userSpaceOnUse">
      <rect width="10" height="6" fill="#b5452f" />
      <path d="M0 5.5h10M5 0v3M0 3h10M2 3v3" stroke="#0a0b0b" stroke-width="0.8" />
    </pattern>
  </defs>

  <!-- The plan on the contractor's clipboard. -->
  <g class="ic-fade" class:off={i < 1}>
    <rect x="8" y="8" width="124" height="94" class="ic-plan" />
    <text x="16" y="23" class="ic-plan-title">PLAN</text>
    {#each plan(i) as row, r}
      <g transform={`translate(16 ${40 + r * 18})`} class="ic-row {row.state}">
        <rect x="0" y="-9" width="11" height="11" />
        <text x="5.5" y="0.5" class="ic-mark">{MARK[row.state]}</text>
        <text x="17" y="0">{row.text}</text>
      </g>
    {/each}
  </g>

  <!-- The house in cross-section: a living room with a brick wall, and a kitchen. -->
  <path d="M144 82L242 42L340 82" class="ic-roof" />
  <g class="ic-fade" class:off={i < 10}>
    <rect x="160" y="80" width="174" height="122" class="ic-paint" />
  </g>
  <rect x="150" y="80" width="10" height="122" fill="url(#ic-brick)" />
  <path d="M150 80H334V202M240 80V202" class="ic-wall" />
  <g class="ic-fade" class:off={i < 3}>
    <path d="M166 87H328M200 87V170M262 87V170M318 87V150" class="ic-wire" />
    <rect x="197" y="170" width="6" height="8" class="ic-outlet" /><rect x="259" y="170" width="6" height="8" class="ic-outlet" />
  </g>
  <g class="ic-fade" class:off={i < 5 || i > 6}>
    <rect x="270" y="180" width="34" height="22" class="ic-ghost {i === 6 ? 'bad' : ''}" />
    {#if i === 6}<path d="M281 185l12 12M293 185l-12 12" class="ic-x" />{/if}
  </g>
  <g class="ic-fade" class:off={i < 8}>
    <path d="M326 202V166" class="ic-pipe" />
    <path d="M306 158h22v8a4 4 0 0 1-4 4h-14a4 4 0 0 1-4-4z" class="ic-sink" />
    <path d="M324 158v-8h-6" class="ic-tap" />
  </g>
  <g class="ic-fade" class:off={i < 12}>
    <rect x="274" y="184" width="34" height="18" class="ic-island" />
    <rect x="270" y="180" width="42" height="5" class="ic-island" />
  </g>
{/snippet}

<div class="ic" bind:this={root}>
  <KitchenScene
    title="One contractor, many trades"
    note={{ text: "every result comes back" }}
    {cast}
    {frames}
    step={stepper.step}
    {still}
    height={230}
    backdrop={house}
    legend={[["contractor", "main agent"], ["trade", "subagent"], ["work order", "task"], ["call back", "tool result"]]}
  />
</div>

<style>
  .ic { max-width: 30rem; margin-inline: auto; }

  .ic-fade { transition: opacity 400ms; }
  .ic-fade.off { opacity: 0; }

  .ic-plan { fill: #16201c; stroke: #34443d; }
  .ic-plan-title { font-size: 9px; letter-spacing: 0.08em; fill: #8b9693; }
  .ic-row text { font-size: 10.5px; fill: #8b9693; }
  .ic-row rect { fill: none; stroke: #8b9693; }
  .ic-row .ic-mark { font-size: 9px; text-anchor: middle; }
  .ic-row.now text { fill: #eef2f0; }
  .ic-row.now rect { stroke: #eef2f0; }
  .ic-row.done text, .ic-row.done .ic-mark { fill: #62bfa8; }
  .ic-row.done rect { stroke: #62bfa8; }
  .ic-row.failed text, .ic-row.failed .ic-mark { fill: #e8836b; }
  .ic-row.failed rect { stroke: #e8836b; }

  .ic-roof { fill: none; stroke: #34443d; stroke-width: 1.5; }
  .ic-wall { fill: none; stroke: #b9c6c0; stroke-width: 1.5; }
  .ic-paint { fill: #62bfa8; opacity: 0.16; }
  .ic-wire { fill: none; stroke: #fde68a; stroke-width: 1.2; stroke-dasharray: 3 2; }
  .ic-outlet { fill: #f4f7f5; stroke: #0a0b0b; }
  .ic-ghost { fill: none; stroke: #8b9693; stroke-dasharray: 3 2; }
  .ic-ghost.bad { stroke: #e8836b; }
  .ic-x { stroke: #e8836b; stroke-width: 2; }
  .ic-pipe { stroke: #7fb6d9; stroke-width: 3; }
  .ic-sink { fill: #f4f7f5; stroke: #0a0b0b; }
  .ic-tap { fill: none; stroke: #b9c6c0; stroke-width: 2; }
  .ic-island { fill: #f4f7f5; stroke: #0a0b0b; }

  @media (prefers-reduced-motion: reduce) {
    .ic-fade { transition: none; }
  }
</style>
