<script lang="ts">
  import { onMount } from "svelte";
  import KitchenScene from "./parts/KitchenScene.svelte";
  import { kitchen, SPOT, stepThrough, type Actor, type Frame, type Stepper } from "./parts/kitchen";

  let { paused = false, stepper = { step: 0, total: 0 } }: { paused?: boolean; stepper?: Stepper } = $props();

  // One order with two dishes, like a message with two intents.
  const extras: Record<string, Actor> = {
    ticket: { kind: "ticket", x: SPOT.ticketAtTable[0], y: SPOT.ticketAtTable[1], hidden: true },
    steak: { kind: "plate", food: "steak", x: SPOT.station.grill[0], y: SPOT.station.grill[1], hidden: true },
    salad2: { kind: "plate", food: "salad", x: SPOT.station.salad[0], y: SPOT.station.salad[1], hidden: true },
  };
  const at = ([x, y]: readonly number[]) => ({ x, y });

  const waiterCast = { ...kitchen({ look: "waiter", label: "waiter" }), ...extras };
  const chefCast = { ...kitchen({ look: "chef", label: "head chef" }), ...extras };
  const order = { x: 48, y: 104, text: "steak + salad" };

  const waiterFrames: Frame[] = [
    { say: "You order two dishes: a steak and a salad.", bubbles: [order], set: { ticket: { hidden: false } } },
    { say: "The waiter reads the ticket and picks one station.", set: { ticket: at(SPOT.ticketAtPass), front: { tone: "lit" } }, bubbles: [{ x: 165, y: 62, text: "grill order!" }] },
    { say: "The whole ticket goes to the grill. Nobody tells the salad station.", set: { ticket: { x: 250, y: 30 }, grill: { tone: "lit" } } },
    { say: "The grill cooks the steak.", set: { ticket: { hidden: true }, steak: { hidden: false } } },
    { say: "It goes straight to your table. The waiter never checks back.", set: { steak: at(SPOT.table[0]) } },
    { say: "✗ The salad never comes. One guess, made before any cooking.", tone: "bad", set: { salad: { tone: "bad" } }, bubbles: [{ x: 48, y: 104, text: "my salad?", tone: "bad" }] },
  ];
  const chefFrames: Frame[] = [
    { say: "The same order: a steak and a salad.", bubbles: [order], set: { ticket: { hidden: false } } },
    { say: "The head chef reads the whole ticket at the pass.", set: { ticket: at(SPOT.ticketAtPass), front: { tone: "lit" } } },
    { say: "Calls the grill for the steak.", set: { grill: { tone: "lit" }, steak: { hidden: false } }, bubbles: [{ x: 165, y: 62, text: "grill: steak!" }] },
    { say: "The steak comes back to the pass, not to the table.", set: { steak: at(SPOT.pass[0]) } },
    { say: "Then calls the salad station.", set: { salad: { tone: "lit" }, salad2: { hidden: false } }, bubbles: [{ x: 165, y: 62, text: "salad: one!" }] },
    { say: "The salad comes back to the pass too.", set: { salad2: at(SPOT.pass[1]) } },
    { say: "✓ Both plates go out together. Every call came back to the chef.", tone: "good", set: { steak: at(SPOT.table[0]), salad2: at(SPOT.table[1]), ticket: { hidden: true } }, bubbles: [{ x: 48, y: 104, text: "all here", tone: "good" }] },
  ];

  const TOTAL = chefFrames.length;
  let still = $state(false);
  let root: HTMLDivElement;

  onMount(() => {
    const stop = stepThrough(root, stepper, TOTAL, 1700, () => paused);
    still = !stop;
    return stop ?? undefined;
  });
</script>

<div class="rvl" bind:this={root}>
  <KitchenScene
    title="The waiter"
    note={{ text: "1 guess · no way back", tone: "bad" }}
    cast={waiterCast}
    frames={waiterFrames}
    step={stepper.step}
    {still}
    legend={[["waiter", "router"], ["stations", "specialists"], ["2 dishes", "2 intents"]]}
  />
  <KitchenScene
    title="The head chef at the pass"
    note={{ text: "every plate comes back" }}
    cast={chefCast}
    frames={chefFrames}
    step={stepper.step}
    {still}
    legend={[["head chef", "main agent"], ["calling a station", "tool call"], ["the pass", "the loop"]]}
  />
</div>

<style>
  .rvl {
    display: grid;
    grid-template-columns: 1fr;
    gap: 0.75rem;
  }
  @media (min-width: 560px) {
    .rvl { grid-template-columns: 1fr 1fr; }
  }
</style>
