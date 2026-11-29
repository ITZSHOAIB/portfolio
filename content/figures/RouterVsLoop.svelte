<script lang="ts">
  import { onMount } from "svelte";
  import { autoplay } from "$lib/utils/autoplay";

  let { paused = false }: { paused?: boolean } = $props();

  // One message with two intents, handled both ways. Each line is one event in the run.
  const router = [
    { text: "router picks: onboarding" },
    { text: "onboarding replies: first-week steps" },
    { text: "Jira access: never handled", tone: "bad" },
  ];
  const loop = [
    { text: "main → delegate_onboarding" },
    { text: "onboarding returns: first-week steps", back: true },
    { text: "main → delegate_access" },
    { text: "access returns: request filed", back: true },
    { text: "main replies to both parts", tone: "good" },
  ];

  // Steps 1 to 5 reveal one more event in each run; 6 and 7 hold the result; 0 resets.
  const STEPS = 8;
  const STEP_MS = 1100;
  let ticks = $state(0);
  let still = $state(false);
  let root: HTMLDivElement;

  const step = $derived(ticks % STEPS);
  const shown = $derived(still ? loop.length : step);
  const done = $derived(still || step >= loop.length);

  onMount(() => {
    const stop = autoplay(root, STEP_MS, () => (ticks += 1), () => paused);
    still = !stop;
    return stop ?? undefined;
  });
</script>

<div class="rvl" bind:this={root}>
  <p class="rvl-task">
    <span>Message</span> I'm moving to the payments team on Monday. What do I need to do, and can you get me into their Jira?
  </p>

  <div class="rvl-grid">
    <div class="rvl-panel">
      <p class="rvl-title">One-way router</p>
      <ol class="rvl-events">
        {#each router as event, i}
          <li class="rvl-event {event.tone ?? ''}" class:shown={shown > i}>
            {#if event.tone === "bad"}<span class="rvl-mark" aria-hidden="true">✗</span>{/if}{event.text}
          </li>
        {/each}
      </ol>
      <p class="rvl-count" class:show={done}>One guess, made before any work</p>
    </div>

    <div class="rvl-panel">
      <p class="rvl-title">Loop with subagents as tools</p>
      <ol class="rvl-events">
        {#each loop as event, i}
          <li class="rvl-event {event.tone ?? ''}" class:back={event.back} class:shown={shown > i}>
            {#if event.tone === "good"}<span class="rvl-mark" aria-hidden="true">✓</span>{/if}{event.text}
          </li>
        {/each}
      </ol>
      <p class="rvl-count" class:show={done}>Control comes back after every call</p>
    </div>
  </div>
</div>

<style>
  .rvl-task {
    margin: 0 0 1rem;
    font-size: 0.9rem;
    font-weight: 600;
    line-height: 1.45;
    color: #fafafa;
  }
  .rvl-task span {
    margin-right: 0.5rem;
    font-size: 0.68rem;
    font-weight: 700;
    letter-spacing: 0.14em;
    text-transform: uppercase;
    color: #8a8a93;
  }
  .rvl-grid {
    display: grid;
    grid-template-columns: 1fr;
    gap: 0.75rem;
  }
  @media (min-width: 560px) {
    .rvl-grid { grid-template-columns: 1fr 1fr; }
  }
  .rvl-panel {
    display: flex;
    flex-direction: column;
    border: 1px solid #1f1f23;
    border-radius: 0.75rem;
    background: #050505;
    padding: 0.9rem 0.9rem 0.75rem;
  }
  .rvl-panel p { margin: 0; }
  .rvl-title {
    margin-bottom: 0.6rem !important;
    font-size: 0.68rem;
    font-weight: 700;
    letter-spacing: 0.14em;
    text-transform: uppercase;
    color: #8a8a93;
  }
  .rvl-events {
    flex: 1;
    margin: 0;
    padding: 0;
    list-style: none;
  }
  .rvl-event {
    margin-bottom: 0.3rem;
    border-radius: 0.3rem;
    padding: 0.15rem 0.45rem;
    font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
    font-size: 0.72rem;
    color: #a1a1aa;
    opacity: 0;
    transition: opacity 250ms, background-color 250ms, color 250ms;
  }
  .rvl-event.shown { opacity: 1; background: rgba(125, 211, 252, 0.08); color: #e0f5ff; }
  /* A result coming back to the main agent sits indented under the call that asked for it. */
  .rvl-event.back { margin-left: 0.9rem; }
  .rvl-event.bad.shown { background: rgba(248, 113, 113, 0.12); color: #fecaca; }
  .rvl-event.good.shown { background: rgba(74, 222, 128, 0.12); color: #dcfce7; }
  .rvl-mark { margin-right: 0.4rem; font-weight: 700; }
  .rvl-count {
    margin-top: 0.6rem !important;
    border-top: 1px solid #1f1f23;
    padding-top: 0.6rem;
    font-size: 0.82rem;
    font-weight: 600;
    color: #8a8a93;
    opacity: 0;
    transition: opacity 300ms, color 300ms;
  }
  .rvl-count.show { opacity: 1; color: #fafafa; }
  @media (prefers-reduced-motion: reduce) {
    .rvl-event, .rvl-count { transition: none; }
  }
</style>
