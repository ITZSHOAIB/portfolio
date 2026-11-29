<script lang="ts">
  import { onMount } from "svelte";
  import KitchenScene from "./parts/KitchenScene.svelte";
  import { stepThrough, type Actor, type Frame, type Stepper } from "./parts/kitchen";

  let { paused = false, stepper = { step: 0, total: 0 } }: { paused?: boolean; stepper?: Stepper } = $props();

  // One contractor fits out a new house with four trades. Each work order flies out from
  // the contractor, and each result flies back and lands under the plan, which changes
  // in the same step. A "can't" comes back the same way and changes the plan.
  const LIVING = 200;
  const KITCHEN = 255;
  const OUT = { x: 90, y: 140 };
  const LAND = { x: 70, y: 116 };
  const worker = (icon: Actor["icon"], label: string, x: number): Actor => ({ kind: "person", look: "hardhat", icon, label, x, y: 188, hidden: true });
  const order = (text: string): Actor => ({ kind: "tag", text, ...OUT, hidden: true, fly: true });
  const result = (text: string, x: number, reply: "ok" | "bad" = "ok"): Actor => ({ kind: "tag", text, x, y: 140, hidden: true, fly: true, reply });
  const send = (x: number) => ({ x, y: 140, hidden: false });
  const back = { ...LAND, hidden: false };
  const gone = { hidden: true };

  const cast: Record<string, Actor> = {
    client: { kind: "person", look: "diner", x: 28, y: 188, label: "client" },
    boss: { kind: "person", look: "hardhat", x: 90, y: 188, label: "contractor" },
    electrician: worker("wiring", "electrician", LIVING),
    plumber: worker("pipes", "plumber", KITCHEN),
    painter: worker("paint", "painter", LIVING),
    carpenter: worker("chair", "carpenter", KITCHEN),
    o1: order("outlets · brick bare"),
    o2: order("sink in island"),
    o3: order("sink on wall"),
    o4: order("paint · brick bare"),
    o5: order("island, no sink"),
    r1: result("done: 6 outlets", LIVING),
    r2: result("✗ no drain there", KITCHEN, "bad"),
    r3: result("done: sink in", KITCHEN),
    r4: result("done: painted", LIVING),
    r5: result("done: island", KITCHEN),
  };
  const say = (x: number, text: string, tone?: "bad" | "good") => ({ x, y: 148, text, tone });

  const frames: Frame[] = [
    { say: "The client tells the contractor what they want: a kitchen, a living room, and the brick wall kept bare.", set: { client: { tone: "lit" } }, bubbles: [say(28, "keep the brick bare")] },
    { say: "The contractor turns it into a plan. None of the trades will ever hear the client.", set: { boss: { tone: "lit" } } },
    { say: "Work order 1 goes out. It's all the electrician knows, so \"brick bare\" has to be written on it.", set: { o1: send(LIVING), electrician: { hidden: false } } },
    { say: "The electrician does the job, and the result comes back to the contractor, who ticks it off.", set: { o1: gone, electrician: gone, r1: back, boss: { tone: "lit" } } },
    { say: "Only then does work order 2 go out: put the sink in the island.", set: { r1: gone, o2: send(KITCHEN), plumber: { hidden: false } } },
    { say: "✗ There's no drain under the island. The failure comes back like any other result.", tone: "bad", set: { o2: gone, r2: back, boss: { tone: "bad" } } },
    { say: "The contractor reads it, changes the plan and sends a new order.", set: { r2: gone, o3: send(KITCHEN), boss: { tone: "lit" } } },
    { say: "The plumber fits the sink on the wall and calls back.", set: { o3: gone, plumber: gone, r3: back, boss: { tone: "lit" } } },
    { say: "Work order 3: paint every wall, brick bare. Again, written on the order.", set: { r3: gone, o4: send(LIVING), painter: { hidden: false } } },
    { say: "Painted, and the result comes back.", set: { o4: gone, painter: gone, r4: back, boss: { tone: "lit" } } },
    { say: "Work order 4: build the island, with no sink.", set: { r4: gone, o5: send(KITCHEN), carpenter: { hidden: false } } },
    { say: "Built, and the last job is ticked off.", set: { o5: gone, carpenter: gone, r5: back, boss: { tone: "lit" } } },
    { say: "✓ The client gets a finished house. Every order went out from the contractor, and every result came back to them.", tone: "good", set: { r5: gone, client: { tone: "good" } }, bubbles: [say(28, "perfect", "good")] },
  ];

  // What the plan shows at each step.
  type Row = { text: string; state: "todo" | "now" | "done" | "failed" };
  const plan = (i: number): Row[] => [
    { text: "1 wiring", state: i >= 3 ? "done" : i >= 2 ? "now" : "todo" },
    { text: i >= 6 ? "2 sink on wall" : "2 sink in island", state: i >= 7 ? "done" : i === 5 ? "failed" : i >= 4 ? "now" : "todo" },
    { text: "3 paint", state: i >= 9 ? "done" : i >= 8 ? "now" : "todo" },
    { text: "4 island", state: i >= 11 ? "done" : i >= 10 ? "now" : "todo" },
  ];
  const MARK = { todo: "", now: "›", done: "✓", failed: "✗" };

  // Which way the call is going at each step, so a paused frame shows it too.
  const CALLS: Record<number, { x: number; dir: "out" | "back"; bad?: boolean }> = {
    2: { x: LIVING, dir: "out" }, 3: { x: LIVING, dir: "back" },
    4: { x: KITCHEN, dir: "out" }, 5: { x: KITCHEN, dir: "back", bad: true },
    6: { x: KITCHEN, dir: "out" }, 7: { x: KITCHEN, dir: "back" },
    8: { x: LIVING, dir: "out" }, 9: { x: LIVING, dir: "back" },
    10: { x: KITCHEN, dir: "out" }, 11: { x: KITCHEN, dir: "back" },
  };
  const arc = (c: { x: number; dir: "out" | "back" }) =>
    c.dir === "out" ? `M108 172Q${(108 + c.x) / 2} 146 ${c.x - 18} 172` : `M${c.x - 8} 150Q${(136 + c.x) / 2} 104 136 116`;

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
    <marker id="ic-head" viewBox="0 0 8 8" refX="6" refY="4" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
      <path d="M0 0L8 4L0 8z" fill="context-stroke" />
    </marker>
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
  <g class="ic-fade" class:off={i < 9}>
    <rect x="160" y="80" width="174" height="122" class="ic-paint" />
  </g>
  <rect x="150" y="80" width="10" height="122" fill="url(#ic-brick)" />
  <path d="M150 80H334V202M240 80V202" class="ic-wall" />
  <g class="ic-fade" class:off={i < 3}>
    <rect x="172" y="170" width="6" height="8" class="ic-outlet" /><rect x="222" y="170" width="6" height="8" class="ic-outlet" />
    <rect x="300" y="170" width="6" height="8" class="ic-outlet" />
  </g>
  <g class="ic-fade" class:off={i !== 5}>
    <rect x="270" y="180" width="34" height="22" class="ic-ghost" />
    <path d="M281 185l12 12M293 185l-12 12" class="ic-x" />
  </g>
  <g class="ic-fade" class:off={i < 7}>
    <path d="M326 202V166" class="ic-pipe" />
    <path d="M306 158h22v8a4 4 0 0 1-4 4h-14a4 4 0 0 1-4-4z" class="ic-sink" />
    <path d="M324 158v-8h-6" class="ic-tap" />
  </g>
  <g class="ic-fade" class:off={i < 11}>
    <rect x="274" y="184" width="34" height="18" class="ic-island" />
    <rect x="270" y="180" width="42" height="5" class="ic-island" />
  </g>

  <!-- The call in flight: out to a trade, or back to the contractor. -->
  {#if CALLS[i]}
    <path d={arc(CALLS[i])} class="ic-call {CALLS[i].dir} {CALLS[i].bad ? 'bad' : ''}" marker-end="url(#ic-head)" />
  {/if}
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
  .ic-call { fill: none; stroke: var(--accent); stroke-width: 1.4; stroke-dasharray: 4 3; }
  .ic-call.bad { stroke: #e8836b; }
  .ic-outlet { fill: #f4f7f5; stroke: #0a0b0b; }
  .ic-ghost { fill: none; stroke: #e8836b; stroke-dasharray: 3 2; }
  .ic-x { stroke: #e8836b; stroke-width: 2; }
  .ic-pipe { stroke: #7fb6d9; stroke-width: 3; }
  .ic-sink { fill: #f4f7f5; stroke: #0a0b0b; }
  .ic-tap { fill: none; stroke: #b9c6c0; stroke-width: 2; }
  .ic-island { fill: #f4f7f5; stroke: #0a0b0b; }

  @media (prefers-reduced-motion: reduce) {
    .ic-fade { transition: none; }
  }
</style>
