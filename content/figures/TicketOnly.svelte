<script lang="ts">
  import { onMount } from "svelte";
  import KitchenScene from "./parts/KitchenScene.svelte";
  import { kitchen, SPOT, stepThrough, type Actor, type Frame, type Stepper } from "./parts/kitchen";

  let { paused = false, stepper = { step: 0, total: 0 } }: { paused?: boolean; stepper?: Stepper } = $props();

  // A station knows only what's on its ticket, and a "can't" comes back like any other result.
  // Pastry sits at the top here, so its shout has open space above it.
  const base = kitchen({ look: "chef", label: "head chef" });
  const cast: Record<string, Actor> = {
    ...base,
    pastry: { ...base.pastry, y: base.grill.y },
    grill: { ...base.grill, y: base.pastry.y },
    first: { kind: "tag", text: "cake · no nuts", x: SPOT.ticketAtPass[0], y: SPOT.ticketAtPass[1], hidden: true },
    second: { kind: "tag", text: "fruit · no nuts", x: 270, y: 72, hidden: true },
    dish: { kind: "plate", food: "salad", x: SPOT.station.salad[0], y: SPOT.station.salad[1], hidden: true },
  };
  const front = (text: string) => ({ x: 165, y: 62, text });
  const you = (text: string, tone?: "bad" | "good") => ({ x: 48, y: 104, text, tone });

  const frames: Frame[] = [
    { say: "You ask the head chef for a birthday dessert, with no nuts.", set: { front: { tone: "lit" } }, bubbles: [you("dessert, no nuts")] },
    { say: "The chef writes everything the dessert needs on a ticket.", set: { first: { hidden: false } } },
    { say: "Pastry can't hear your table. The ticket is all it knows.", set: { first: { x: 236, y: 30 }, pastry: { tone: "lit" } } },
    { say: "✗ Pastry is out of cream, and says so.", tone: "bad", set: { first: { hidden: true }, pastry: { tone: "bad" } }, bubbles: [{ x: 290, y: 4, text: "out of cream!" }] },
    { say: "That answer comes back to the chef like any other result.", set: { front: { tone: "lit" } }, bubbles: [front("no cake, then")] },
    { say: "The chef picks another dessert and writes a new ticket for the salad station.", set: { second: { hidden: false }, salad: { tone: "lit" } }, bubbles: [front("fruit, no nuts!")] },
    { say: "The salad station makes it from the ticket.", set: { second: { hidden: true }, dish: { hidden: false } } },
    { say: "✓ You get your dessert. The failure was just a result the chef could act on.", tone: "good", set: { dish: { x: SPOT.table[0][0], y: SPOT.table[0][1] } }, bubbles: [you("perfect", "good")] },
  ];

  let still = $state(false);
  let root: HTMLDivElement;

  onMount(() => {
    const stop = stepThrough(root, stepper, frames.length, 2000, () => paused);
    still = !stop;
    return stop ?? undefined;
  });
</script>

<div class="to" bind:this={root}>
  <KitchenScene
    title="The station only sees the ticket"
    note={{ text: "a failure is a result" }}
    {cast}
    {frames}
    step={stepper.step}
    {still}
    legend={[["ticket", "task"], ["station", "subagent"], ["\"out of cream\"", "tool error"]]}
  />
</div>

<style>
  /* One scene, so keep it near phone size instead of filling a wide column. */
  .to { max-width: 26rem; margin-inline: auto; }
</style>
