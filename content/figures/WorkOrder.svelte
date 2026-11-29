<script lang="ts">
  import { onMount } from "svelte";
  import KitchenScene from "./parts/KitchenScene.svelte";
  import { stepThrough, type Actor, type Frame, type Stepper } from "./parts/kitchen";

  let { paused = false, stepper = { step: 0, total: 0 } }: { paused?: boolean; stepper?: Stepper } = $props();

  // A trade knows only what's on its work order, and a "can't" comes back like any other result.
  // Built on the kitchen engine: the desk is a table, the trades are stations.
  const cast: Record<string, Actor> = {
    owner: { kind: "person", look: "diner", x: 48, y: 168, label: "homeowner" },
    boss: { kind: "person", look: "hardhat", x: 165, y: 138 },
    desk: { kind: "table", x: 165, y: 152, label: "contractor" },
    wiring: { kind: "station", icon: "wiring", label: "wiring", x: 290, y: 44 },
    pipes: { kind: "station", icon: "pipes", label: "pipes", x: 290, y: 98 },
    paint: { kind: "station", icon: "paint", label: "paint", x: 290, y: 152 },
    first: { kind: "tag", text: "outlet · keep brick", x: 165, y: 92, hidden: true },
    second: { kind: "tag", text: "new panel, then outlet", x: 165, y: 92, hidden: true },
  };
  const owner = (text: string, tone?: "bad" | "good") => ({ x: 48, y: 128, text, tone });
  const boss = (text: string) => ({ x: 165, y: 96, text });
  const AT_WIRING = { x: 246, y: 12 };

  const frames: Frame[] = [
    { say: "You ask the contractor for an outlet by the sofa, and to leave the brick wall alone.", set: { boss: { tone: "lit" } }, bubbles: [owner("outlet, keep the brick")] },
    { say: "The contractor writes everything the job needs on a work order.", set: { first: { hidden: false } } },
    { say: "The electrician never met you. The work order is all they know.", set: { first: AT_WIRING, wiring: { tone: "lit" } } },
    { say: "✗ The fuse panel is full, so the outlet can't go in. The electrician calls back.", tone: "bad", set: { first: { hidden: true }, wiring: { tone: "bad" } }, bubbles: [{ x: 290, y: 4, text: "panel's full!" }] },
    { say: "That call comes back to the contractor like any other result.", set: { boss: { tone: "lit" } }, bubbles: [boss("panel's full, noted")] },
    { say: "The contractor changes the plan and writes a new work order.", set: { second: { hidden: false } } },
    { say: "The electrician does exactly what the new order says.", set: { second: AT_WIRING, wiring: { tone: "lit" } } },
    { say: "✓ You get the outlet, and the brick wall is untouched. The failure was just a result the contractor could act on.", tone: "good", set: { second: { hidden: true }, wiring: { tone: "good" } }, bubbles: [owner("perfect", "good")] },
  ];

  let still = $state(false);
  let root: HTMLDivElement;

  onMount(() => {
    const stop = stepThrough(root, stepper, frames.length, 2000, () => paused);
    still = !stop;
    return stop ?? undefined;
  });
</script>

<div class="wo" bind:this={root}>
  <KitchenScene
    title="The trade only sees the work order"
    note={{ text: "a failure is a result" }}
    {cast}
    {frames}
    step={stepper.step}
    {still}
    legend={[["work order", "task"], ["trade", "subagent"], ["\"panel's full\"", "tool error"]]}
  />
</div>

<style>
  /* One scene, so keep it near phone size instead of filling a wide column. */
  .wo { max-width: 26rem; margin-inline: auto; }
</style>
