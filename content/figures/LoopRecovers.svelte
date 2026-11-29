<script lang="ts">
  import { onMount } from "svelte";
  import KitchenScene from "./parts/KitchenScene.svelte";
  import { kitchen, SPOT, stepThrough, type Actor, type Frame, type Stepper } from "./parts/kitchen";

  let { paused = false, stepper = { step: 0, total: 0 } }: { paused?: boolean; stepper?: Stepper } = $props();

  const at = ([x, y]: readonly number[]) => ({ x, y });
  const hiddenAt = (food: Actor["food"], [x, y]: readonly number[]): Actor => ({ kind: "plate", food, x, y, hidden: true });
  const cast = (extra: Record<string, Actor>) => ({ ...kitchen({ look: "chef", label: "head chef" }), ...extra });
  const chef = (text: string, tone?: "bad" | "good") => ({ x: 165, y: 62, text, tone });
  const you = (text: string, tone?: "bad" | "good") => ({ x: 48, y: 104, text, tone });

  // Three things the head chef can do because every plate comes back to the pass.
  const scenarios: { name: string; note: string; legend: [string, string]; cast: Record<string, Actor>; frames: Frame[] }[] = [
    {
      name: "Unclear order",
      note: "check first, then cook",
      legend: ["asking the stations", "checking before acting"],
      cast: cast({ dish: hiddenAt("salad", SPOT.station.salad) }),
      frames: [
        { say: "You ask for “something light”. Fish? A salad? The chef doesn't guess.", bubbles: [you("something light?")] },
        { say: "The chef checks with the grill first.", set: { grill: { tone: "lit" } }, bubbles: [chef("any fish today?")] },
        { say: "Sold out. That rules it out.", set: { grill: { tone: "bad" } }, bubbles: [{ x: 290, y: 22, text: "fish is gone", tone: "bad" }] },
        { say: "So the chef asks the salad station.", set: { salad: { tone: "lit" }, dish: { hidden: false } }, bubbles: [chef("salad special?")] },
        { say: "The salad comes back to the pass.", set: { dish: at(SPOT.pass[0]) } },
        { say: "✓ You get something light that the kitchen can actually make.", tone: "good", set: { dish: at(SPOT.table[1]) }, bubbles: [you("perfect", "good")] },
      ],
    },
    {
      name: "Burnt steak",
      note: "the failure comes back",
      legend: ["burnt plate at the pass", "error as a tool result"],
      cast: cast({
        ticket: { kind: "ticket", x: SPOT.ticketAtTable[0], y: SPOT.ticketAtTable[1], hidden: true },
        burnt: hiddenAt("burnt", SPOT.station.grill),
        steak: hiddenAt("steak", SPOT.station.grill),
      }),
      frames: [
        { say: "You order a steak.", set: { ticket: { hidden: false } }, bubbles: [you("one steak")] },
        { say: "The chef calls it to the grill.", set: { ticket: at(SPOT.ticketAtPass), grill: { tone: "lit" }, burnt: { hidden: false } }, bubbles: [chef("grill: steak!")] },
        { say: "✗ It comes back burnt. The chef sees it at the pass, before you do.", tone: "bad", set: { burnt: { ...at(SPOT.pass[0]), tone: "bad" } } },
        { say: "The chef reads what went wrong and tries again.", set: { burnt: { hidden: true }, grill: { tone: "lit" }, steak: { hidden: false } }, bubbles: [chef("re-fire it!")] },
        { say: "The second steak comes back right.", set: { steak: at(SPOT.pass[0]) } },
        { say: "✓ You get your steak. You never saw the burnt one.", tone: "good", set: { steak: at(SPOT.table[0]), ticket: { hidden: true } }, bubbles: [you("lovely", "good")] },
      ],
    },
    {
      name: "Check the plate",
      note: "check before it goes out",
      legend: ["plate vs ticket", "validating the answer"],
      cast: cast({
        ticket: { kind: "ticket", x: SPOT.ticketAtTable[0], y: SPOT.ticketAtTable[1], hidden: true },
        steak: hiddenAt("steak", SPOT.station.grill),
        side: hiddenAt("salad", SPOT.station.salad),
      }),
      frames: [
        { say: "You order a steak and a salad.", set: { ticket: { hidden: false } }, bubbles: [you("steak + salad")] },
        { say: "The chef calls the steak.", set: { ticket: at(SPOT.ticketAtPass), grill: { tone: "lit" }, steak: { hidden: false } }, bubbles: [chef("grill: steak!")] },
        { say: "The steak comes back, and the chef nearly sends it out.", set: { steak: at(SPOT.pass[0]) } },
        { say: "✗ First, the chef checks the plate against the ticket. The salad is missing.", tone: "bad", set: { ticket: { tone: "bad" }, front: { tone: "lit" } }, bubbles: [chef("ticket says salad", "bad")] },
        { say: "The chef fixes the mistake before you ever see it.", set: { salad: { tone: "lit" }, side: { hidden: false } }, bubbles: [chef("salad: one!")] },
        { say: "The salad comes back to the pass.", set: { side: at(SPOT.pass[1]) } },
        { say: "✓ The plate matches the ticket, so it goes out.", tone: "good", set: { steak: at(SPOT.table[0]), side: at(SPOT.table[1]), ticket: { hidden: true } }, bubbles: [you("all here", "good")] },
      ],
    },
  ];

  // One step counter runs through all three scenarios in turn.
  const starts = scenarios.map((_, i) => scenarios.slice(0, i).reduce((n, s) => n + s.frames.length, 0));
  const TOTAL = scenarios.reduce((n, s) => n + s.frames.length, 0);
  const current = $derived(starts.findLastIndex((start) => stepper.step >= start));

  let still = $state(false);
  let root: HTMLDivElement;

  onMount(() => {
    const stop = stepThrough(root, stepper, TOTAL, 1800, () => paused, 1);
    still = !stop;
    return stop ?? undefined;
  });
</script>

<div class="lr" bind:this={root}>
  {#if still}
    <div class="lr-stack">
      {#each scenarios as s, i}
        <KitchenScene title={`${i + 1} · ${s.name}`} note={{ text: s.note }} cast={s.cast} frames={s.frames} step={0} still legend={[s.legend]} />
      {/each}
    </div>
  {:else}
    {@const s = scenarios[current]}
    <ol class="lr-tabs">
      {#each scenarios as tab, i}
        <li class:on={i === current}>{i + 1} · {tab.name}</li>
      {/each}
    </ol>
    {#key current}
      <KitchenScene
        title={`${current + 1} · ${s.name}`}
        note={{ text: s.note }}
        cast={s.cast}
        frames={s.frames}
        step={stepper.step - starts[current]}
        {still}
        legend={[["head chef", "main agent"], s.legend]}
      />
    {/key}
  {/if}
</div>

<style>
  /* Tabs like the footer tabs on the blog covers: hairline cells, the current one filled. */
  .lr-tabs {
    display: flex;
    margin: 0 0 0.75rem;
    padding: 0;
    list-style: none;
    border: 1px solid #232928;
    font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
    font-size: 0.68rem;
  }
  .lr-tabs li {
    flex: 1;
    margin: 0;
    padding: 0.4rem 0.3rem;
    text-align: center;
    color: #8b9693;
    transition: background-color 300ms, color 300ms;
  }
  .lr-tabs li + li { border-left: 1px solid #232928; }
  .lr-tabs li.on { background: #62bfa8; color: #04140f; }
  .lr-stack { display: grid; gap: 1rem; }
  @media (prefers-reduced-motion: reduce) {
    .lr-tabs li { transition: none; }
  }
</style>
