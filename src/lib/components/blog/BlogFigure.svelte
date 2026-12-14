<script lang="ts">
  import { ChevronLeft, ChevronRight, Pause, Play } from "@lucide/svelte";
  import { onMount } from "svelte";
  import { figureComponents, figures } from "$content/figures";

  let { id }: { id: string } = $props();

  const Figure = $derived(figureComponents[id]);
  const meta = $derived(figures[id]);

  let paused = $state(false);
  // Figures that play in steps report how many they have; Back and Next then appear.
  const stepper = $state({ step: 0, total: 0 });
  const go = (by: number) => {
    paused = true;
    stepper.step = (stepper.step + by + stepper.total) % stepper.total;
  };
  let canMove = $state(false);
  onMount(() => {
    canMove = !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  });
</script>

{#if Figure && meta}
  <figure id={`figure-${id}`} class="blog-figure" class:is-paused={paused} class:blog-figure--dark={meta.dark} aria-labelledby={`caption-${id}`}>
    <!-- Animated visuals change on a timer, so screen readers get the description instead. -->
    <div aria-hidden={canMove ? "true" : undefined}><Figure {paused} {stepper} /></div>
    {#if canMove}<p class="sr-only">{meta.description}</p>{/if}
    {#if canMove}
      <button
        type="button"
        class="figure-pause"
        aria-pressed={paused}
        aria-label={paused ? "Play animation" : "Pause animation"}
        onclick={() => (paused = !paused)}
      >
        {#if paused}<Play class="size-3.5" aria-hidden="true" />{:else}<Pause class="size-3.5" aria-hidden="true" />{/if}
      </button>
    {/if}
    {#if canMove && stepper.total}
      <div class="figure-steps">
        <button type="button" aria-label="Previous step" onclick={() => go(-1)}>
          <ChevronLeft class="size-3.5" aria-hidden="true" />
        </button>
        <span aria-live={paused ? "polite" : "off"}>Step {stepper.step + 1} of {stepper.total}</span>
        <button type="button" aria-label="Next step" onclick={() => go(1)}>
          <ChevronRight class="size-3.5" aria-hidden="true" />
        </button>
      </div>
    {/if}
    <figcaption id={`caption-${id}`}>{meta.caption}</figcaption>
  </figure>
{/if}
