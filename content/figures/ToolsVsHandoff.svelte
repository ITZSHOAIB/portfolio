<script lang="ts">
  import { onMount } from "svelte";
  import KitchenScene from "./parts/KitchenScene.svelte";
  import { SPOT, stepThrough, type Actor, type Frame, type Stepper } from "./parts/kitchen";

  let { paused = false, stepper = { step: 0, total: 0 } }: { paused?: boolean; stepper?: Stepper } = $props();

  // Your table, the waiter at the pass, and a pastry cook behind the pastry station.
  // The "your host" tag sits over whoever owns your table.
  const cast: Record<string, Actor> = {
    diner: { kind: "person", look: "diner", x: 48, y: 138 },
    table: { kind: "table", x: 48, y: 152, label: "you" },
    front: { kind: "person", look: "waiter", x: 165, y: 128 },
    pass: { kind: "pass", x: 165, y: 162, label: "waiter" },
    cook: { kind: "person", look: "cook", x: 290, y: 118 },
    pastry: { kind: "station", icon: "pastry", label: "pastry", x: 290, y: 152 },
    note: { kind: "ticket", x: SPOT.ticketAtTable[0], y: SPOT.ticketAtTable[1], hidden: true },
    host: { kind: "tag", text: "your host", x: 165, y: 84 },
  };
  const ask = { x: 48, y: 104, text: "nut-free cake?" };

  const toolFrames: Frame[] = [
    { say: "You ask the waiter if the cake is nut-free.", bubbles: [ask] },
    { say: "The waiter takes the question to the pastry cook.", set: { note: { hidden: false, x: 262, y: 116 }, cook: { tone: "lit" } } },
    { say: "The cook answers the waiter, not you.", set: { note: { x: 126, y: 112 }, front: { tone: "lit" } }, bubbles: [{ x: 290, y: 76, text: "yes, nut-free" }] },
    { say: "✓ The waiter answers you. Your table stays with the waiter.", tone: "good", set: { note: { hidden: true } }, bubbles: [{ x: 165, y: 62, text: "yes, it's nut-free", tone: "good" }] },
    { say: "Your next question goes to the waiter, who can ask anyone.", set: { front: { tone: "lit" } }, bubbles: [{ x: 48, y: 104, text: "and the bill?" }] },
  ];
  const handoffFrames: Frame[] = [
    { say: "You ask the waiter if the cake is nut-free.", bubbles: [ask] },
    { say: "The waiter hands your table to the pastry cook.", set: { host: { x: 290, y: 66 }, front: { tone: "dim" } }, bubbles: [{ x: 165, y: 62, text: "over to pastry" }] },
    { say: "The cook comes over and answers you directly.", set: { cook: { x: 100, y: 138 }, host: { x: 100, y: 86 }, front: { tone: "dim" } }, bubbles: [{ x: 120, y: 72, text: "yes, nut-free" }] },
    { say: "Your next question goes to the cook too, though it isn't about cake.", set: { front: { tone: "dim" } }, bubbles: [{ x: 48, y: 104, text: "and the bill?" }] },
    { say: "A handoff is right when the specialist should own the table. Here the next ask needed the waiter.", tone: "bad", set: { front: { tone: "dim" }, cook: { tone: "bad" } }, bubbles: [{ x: 120, y: 72, text: "not my area", tone: "bad" }] },
  ];

  let still = $state(false);
  let root: HTMLDivElement;

  onMount(() => {
    const stop = stepThrough(root, stepper, toolFrames.length, 1900, () => paused);
    still = !stop;
    return stop ?? undefined;
  });
</script>

<div class="tvh" bind:this={root}>
  <KitchenScene
    title="Agent as tool"
    note={{ text: "“let me ask the kitchen”" }}
    {cast}
    frames={toolFrames}
    step={stepper.step}
    {still}
    legend={[["waiter", "main agent"], ["asking the cook", "tool call"]]}
  />
  <KitchenScene
    title="Handoff"
    note={{ text: "“the cook will take your table”" }}
    {cast}
    frames={handoffFrames}
    step={stepper.step}
    {still}
    legend={[["handing over", "handoff"], ["your host", "owns the reply"]]}
  />
</div>

<style>
  .tvh {
    display: grid;
    grid-template-columns: 1fr;
    gap: 0.75rem;
  }
  @media (min-width: 560px) {
    .tvh { grid-template-columns: 1fr 1fr; }
  }
</style>
