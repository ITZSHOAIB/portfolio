<script lang="ts">
  import { onMount } from "svelte";
  import KitchenScene from "./parts/KitchenScene.svelte";
  import { kitchen, SPOT, stepThrough, type Actor, type Frame, type Stepper } from "./parts/kitchen";

  let { paused = false, stepper = { step: 0, total: 0 } }: { paused?: boolean; stepper?: Stepper } = $props();

  // The salad station's result has one detail that matters to you: no nuts.
  // Shouted, the chef has to retell it. Written on the plate, it just travels.
  // Salad sits at the top here, so its shout and its note have open space above them.
  const [sx, sy] = SPOT.station.grill;
  const plate = (x: number, y: number) => ({ x, y });
  const label = (x: number, y: number) => ({ x, y: y - 18 });
  const base = kitchen({ look: "chef", label: "head chef" });
  const cast: Record<string, Actor> = {
    ...base,
    salad: { ...base.salad, y: base.grill.y },
    grill: { ...base.grill, y: base.salad.y },
    dish: { kind: "plate", food: "salad", x: sx, y: sy, hidden: true },
    card: { kind: "tag", text: "no nuts", x: sx, y: sy - 18, hidden: true },
  };
  const [px, py] = SPOT.pass[0];
  const [tx, ty] = SPOT.table[1];

  const shoutFrames: Frame[] = [
    { say: "The salad station finishes your salad and shouts what it did.", set: { salad: { tone: "lit" }, dish: { hidden: false } }, bubbles: [{ x: sx, y: sy - 12, text: "swapped nuts for seeds!" }] },
    { say: "The salad reaches the pass. The chef heard it in passing.", set: { dish: plate(px, py) } },
    { say: "The chef retells it in a few words.", set: { dish: plate(tx, ty) }, bubbles: [{ x: 165, y: 62, text: "here's your salad" }] },
    { say: "✗ The detail you needed didn't survive the retelling.", tone: "bad", bubbles: [{ x: 48, y: 104, text: "any nuts?", tone: "bad" }] },
  ];
  const cardFrames: Frame[] = [
    { say: "The salad station finishes your salad and writes it on the plate.", set: { salad: { tone: "lit" }, dish: { hidden: false }, card: { hidden: false } } },
    { say: "The note travels with the plate. Nobody has to remember it.", set: { dish: plate(px, py), card: label(px, py) } },
    { say: "The chef passes it on as it is.", set: { dish: plate(tx, ty), card: label(tx, ty) } },
    { say: "✓ Every detail arrives, because nothing was retold.", tone: "good", bubbles: [{ x: 48, y: 104, text: "no nuts, great", tone: "good" }] },
  ];

  let still = $state(false);
  let root: HTMLDivElement;

  onMount(() => {
    const stop = stepThrough(root, stepper, shoutFrames.length, 2000, () => paused);
    still = !stop;
    return stop ?? undefined;
  });
</script>

<div class="sr" bind:this={root}>
  <KitchenScene
    title="Shouted, then retold"
    note={{ text: "details slip", tone: "bad" }}
    {cast}
    frames={shoutFrames}
    step={stepper.step}
    {still}
    legend={[["shouting", "prose result"], ["retelling", "paraphrase"]]}
  />
  <KitchenScene
    title="Written on the plate"
    note={{ text: "the note travels" }}
    {cast}
    frames={cardFrames}
    step={stepper.step}
    {still}
    legend={[["note on the plate", "output schema"]]}
  />
</div>

<style>
  .sr {
    display: grid;
    grid-template-columns: 1fr;
    gap: 0.75rem;
  }
  @media (min-width: 560px) {
    .sr { grid-template-columns: 1fr 1fr; }
  }
</style>
