<script lang="ts">
  import { onMount } from "svelte";
  import { stepThrough, type Stepper } from "./parts/kitchen";

  let { paused = false, stepper = { step: 0, total: 0 } }: { paused?: boolean; stepper?: Stepper } = $props();

  // Three questions in one chat, three tools on one server, three small apps.
  // Steps 0-3 are the sprint board, 4-6 the signups chart, 7-9 the task preview.
  const TOTAL = 10;
  const tools = ["show_sprint", "show_signups", "create_tasks"];
  const asks = ["What's left in the sprint?", "Why did signups dip last week?", "Make tasks so this can't happen again."];
  const START = [0, 4, 7];
  const exchangeAt = (i: number) => (i >= START[2] ? 2 : i >= START[1] ? 1 : 0);

  // Signups for last week; Wednesday is the dip.
  const days = ["M", "T", "W", "T", "F", "S", "S"];
  const signups = [340, 352, 212, 298, 336, 318, 344];
  const px = (d: number) => 16 + d * 61;
  const py = (v: number) => 78 - ((v - 180) / 200) * 66;
  const line = signups.map((v, d) => `${d ? "L" : "M"}${px(d)} ${py(v)}`).join("");

  let still = $state(false);
  let root: HTMLDivElement;
  // Still: every exchange in its final state.
  const step = $derived(still ? TOTAL : stepper.step);
  const shown = $derived(still ? [0, 1, 2] : [exchangeAt(step)]);

  onMount(() => {
    const stop = stepThrough(root, stepper, TOTAL, 1900, () => paused);
    still = !stop;
    return stop ?? undefined;
  });
</script>

{#snippet logo()}<span class="ac-logo" aria-hidden="true"></span>{/snippet}

{#snippet sprint(i: number)}
  <div class="ac-card">
    <div class="ac-head">{@render logo()}Tasklane <span>Sprint 14</span></div>
    <div class="ac-board">
      <div><b>To do</b>
        {#if i === 2}<span class="ac-slot"><span class="ac-task ghost">Fix login on Safari<small>Bug</small></span><span class="ac-task lifted">Fix login on Safari<small class="red">Bug</small><span class="ac-pointer" aria-hidden="true"></span></span></span>
        {:else if i < 2}<span class="ac-task">Fix login on Safari<small class="red">Bug</small></span>{/if}
        <span class="ac-task">Export as CSV<small class="blue">Feature</small></span>
      </div>
      <div><b>In progress</b><span class="ac-task">Onboarding flow<small class="amber">Blocked</small></span></div>
      <div><b>Review</b><span class="ac-task">Team invites<small class="green">Ready</small></span>
        {#if i >= 3}<span class="ac-task moved">Fix login on Safari<small class="red">Bug</small></span>{/if}
      </div>
    </div>
  </div>
  {#if i >= 3}<p class="ac-done"><span aria-hidden="true">✓</span> Moved to Review · saved in Tasklane</p>{/if}
{/snippet}

{#snippet chart(i: number)}
  <div class="ac-card">
    <div class="ac-head">{@render logo()}Tasklane <span>Signups, last 7 days</span></div>
    <svg class="ac-chart" viewBox="0 0 400 98" aria-hidden="true">
      <path d="M16 78H382" class="ac-axis" />
      <path d={`${line}L${px(6)} 78L${px(0)} 78Z`} class="ac-area" />
      <path d={line} class="ac-line" />
      {#each signups as v, d}<circle cx={px(d)} cy={py(v)} r={d === 2 ? 4.5 : 2.5} class:dip={d === 2} />{/each}
      {#each days as day, d}<text x={px(d)} y="94">{day}</text>{/each}
      {#if i >= 5}
        <g class="ac-tip">
          <rect x={px(2) + 10} y={py(212) - 15} width="104" height="26" rx="6" />
          <text x={px(2) + 62} y={py(212) + 3}>212 · −38%</text>
        </g>
      {/if}
    </svg>
  </div>
  {#if i >= 6}<p class="ac-ai">Wednesday is the day the Safari login bug went out, the one you just moved to Review.</p>{/if}
{/snippet}

{#snippet tasks(i: number)}
  <div class="ac-card">
    <div class="ac-head">{@render logo()}Tasklane <span>Create 2 tasks in Sprint 15?</span></div>
    <ul class="ac-new">
      <li><span class="ac-check" aria-hidden="true">✓</span>Add a Safari login test to CI</li>
      <li><span class="ac-check" aria-hidden="true">✓</span>Alert when daily signups drop 20%</li>
    </ul>
    <div class="ac-actions">
      <span class="ac-btn">Edit</span>
      <span class="ac-btn primary" class:pressed={i === 8}>Create 2 tasks{#if i === 8}<span class="ac-pointer" aria-hidden="true"></span>{/if}</span>
    </div>
  </div>
  {#if i >= 9}
    <p class="ac-done"><span aria-hidden="true">✓</span> Created 2 tasks · saved in Tasklane</p>
    <p class="ac-ai">Done. Both are in Sprint 15.</p>
  {/if}
{/snippet}

<div class="ac" class:paused bind:this={root}>
  <div class="ac-server">
    <span>One MCP server</span>
    {#each tools as tool, t}<code class:lit={!still && exchangeAt(step) === t} class:used={still || exchangeAt(step) > t}>{tool}</code>{/each}
  </div>

  <div class="ac-win" class:still>
    <div class="ac-bar" aria-hidden="true"><i></i><i></i><i></i><span>Chat</span></div>
    <div class="ac-chat">
      {#each shown as ex (ex)}
        <div class="ac-ex">
          <p class="ac-you">{asks[ex]}</p>
          <p class="ac-tool">{step > START[ex] ? "Used" : "Calling"} Tasklane · <code>{tools[ex]}</code></p>
          {#if step > START[ex]}
            {#if ex === 0}{@render sprint(step)}{:else if ex === 1}{@render chart(step)}{:else}{@render tasks(step)}{/if}
          {/if}
        </div>
      {/each}
    </div>
  </div>
</div>

<style>
  .ac {
    --tl: #f0634f;
    --red: light-dark(#a12f1c, #f09a87);
    --amber: light-dark(#6b4600, #e8c26a);
    --green: light-dark(#14603a, #7fd3a5);
    --blue: light-dark(#2c5fb8, #8fb4f2);
    --g: 0.4rem;
    max-width: 34rem;
    margin-inline: auto;
  }
  .ac-server { display: flex; flex-wrap: wrap; align-items: center; justify-content: center; gap: 0.35rem; margin-bottom: 0.7rem; font-size: 0.75rem; color: var(--color-ink-13); }
  .ac-server span { margin-right: 0.2rem; font-weight: 600; }
  .ac-server code { border: 1px solid var(--color-ink-9); border-radius: 999px; background: var(--color-inset); padding: 0.1rem 0.55rem; font-size: 0.7rem; color: var(--color-ink-14); transition: border-color 300ms, background-color 300ms, color 300ms; }
  .ac-server code.used { color: var(--color-ink-16); }
  .ac-server code.lit { border-color: var(--accent-ink); background: color-mix(in srgb, var(--accent-ink) 12%, var(--color-inset)); color: var(--color-ink-17); }

  .ac-win { overflow: hidden; border: 1px solid var(--color-ink-9); border-radius: 0.9rem; background: var(--color-surface); }
  .ac-bar { display: flex; align-items: center; gap: 0.35rem; border-bottom: 1px solid var(--color-ink-9); padding: 0.5rem 0.8rem; font-size: 0.72rem; color: var(--color-ink-13); }
  .ac-bar i { width: 0.5rem; height: 0.5rem; border-radius: 50%; background: var(--color-ink-10); }
  .ac-bar span { margin-left: 0.4rem; }
  /* Fixed height while playing, so the page doesn't jump between questions. */
  .ac-chat { height: 21rem; padding: 0.9rem; }
  .still .ac-chat { height: auto; }
  .ac-ex { display: flex; flex-direction: column; gap: 0.55rem; animation: ac-in 450ms ease-out; }
  .still .ac-ex + .ac-ex { margin-top: 1.2rem; border-top: 1px solid var(--color-ink-9); padding-top: 1.2rem; }

  .ac-you { align-self: flex-end; max-width: 85%; margin: 0; border-radius: 0.9rem; background: var(--color-control); padding: 0.45rem 0.8rem; font-size: 0.85rem; color: var(--color-ink-16); }
  .ac-tool { margin: 0; font-size: 0.72rem; color: var(--color-ink-13); }
  .ac-tool code { font-size: 0.7rem; }
  .ac-ai { margin: 0; font-size: 0.85rem; line-height: 1.55; color: var(--color-ink-15); animation: ac-in 400ms ease-out; }
  .ac-done { display: flex; gap: 0.4rem; width: fit-content; margin: 0; border-radius: 0.5rem; background: color-mix(in srgb, var(--green) 14%, transparent); padding: 0.3rem 0.6rem; font-size: 0.75rem; font-weight: 600; color: var(--green); animation: ac-in 400ms ease-out; }

  .ac-card { overflow: hidden; border: 1px solid var(--color-ink-9); border-radius: 0.7rem; background: var(--color-inset); animation: ac-in 450ms ease-out; }
  .ac-head { display: flex; align-items: center; gap: 0.45rem; border-bottom: 1px solid var(--color-ink-9); padding: 0.45rem 0.7rem; font-size: 0.75rem; font-weight: 600; color: var(--color-ink-17); }
  .ac-head span { font-weight: 400; color: var(--color-ink-13); }
  .ac-logo { width: 0.95rem; height: 0.95rem; flex: none; border-radius: 0.25rem; background: linear-gradient(135deg, #ff7a59, #f04e74); }

  .ac-board { display: grid; grid-template-columns: repeat(3, 1fr); gap: var(--g); padding: 0.6rem; }
  .ac-board > div { display: flex; flex-direction: column; gap: var(--g); min-width: 0; }
  .ac-board b { font-size: 0.6rem; font-weight: 600; letter-spacing: 0.05em; text-transform: uppercase; color: var(--color-ink-13); }
  .ac-task { position: relative; display: block; border: 1px solid var(--color-ink-9); border-radius: 0.4rem; background: var(--color-surface); padding: 0.35rem 0.45rem; font-size: 0.7rem; line-height: 1.3; color: var(--color-ink-16); }
  .ac-task small { display: block; width: fit-content; margin-top: 0.3rem; border-radius: 999px; padding: 0 0.4rem; font-size: 0.6rem; font-weight: 600; }
  .ac-task small.red { background: color-mix(in srgb, var(--red) 15%, transparent); color: var(--red); }
  .ac-task small.amber { background: color-mix(in srgb, var(--amber) 15%, transparent); color: var(--amber); }
  .ac-task small.green { background: color-mix(in srgb, var(--green) 15%, transparent); color: var(--green); }
  .ac-task small.blue { background: color-mix(in srgb, var(--blue) 15%, transparent); color: var(--blue); }
  /* The dashed spot the card leaves; a hidden copy keeps it the card's size. */
  .ac-slot { position: relative; display: block; border: 1px dashed var(--color-ink-10); border-radius: 0.4rem; }
  .ac-task.ghost { visibility: hidden; border-color: transparent; }
  .ac-task.lifted { position: absolute; inset: -1px; z-index: 1; border-color: var(--tl); box-shadow: 0 10px 22px rgb(0 0 0 / 0.2); animation: ac-drag 1400ms ease-in-out 200ms both; }
  .ac-task.moved { border-color: var(--tl); animation: ac-in 400ms ease-out; }

  /* The pointer that does the dragging and the clicking. */
  .ac-pointer { position: absolute; right: 0.6rem; bottom: -0.55rem; width: 1rem; height: 1.25rem; background: var(--color-ink-17); clip-path: polygon(0 0, 0 78%, 26% 60%, 44% 100%, 58% 94%, 41% 56%, 74% 56%); filter: drop-shadow(0 0 1px var(--color-ink-0)); }

  .ac-chart { display: block; width: 100%; padding: 0.4rem 0.6rem 0.2rem; }
  .ac-axis { stroke: var(--color-ink-9); }
  .ac-area { fill: color-mix(in srgb, var(--accent-ink) 12%, transparent); }
  .ac-line { fill: none; stroke: var(--accent-ink); stroke-width: 2; stroke-linejoin: round; }
  .ac-chart circle { fill: var(--accent-ink); }
  .ac-chart circle.dip { fill: var(--tl); stroke: var(--color-inset); stroke-width: 2; }
  .ac-chart text { font-size: 11px; text-anchor: middle; fill: var(--color-ink-13); }
  .ac-tip { animation: ac-in 400ms ease-out; }
  .ac-tip rect { fill: var(--color-ink-17); }
  .ac-tip text { font-size: 12.5px; font-weight: 600; fill: var(--color-ink-0); }

  .ac-new { display: grid; gap: 0.35rem; margin: 0; padding: 0.6rem 0.7rem; list-style: none; font-size: 0.78rem; color: var(--color-ink-16); }
  .ac-new li { display: flex; align-items: center; gap: 0.5rem; }
  .ac-check { display: grid; place-items: center; width: 1rem; height: 1rem; flex: none; border-radius: 0.25rem; background: var(--tl); font-size: 0.65rem; color: #fff; }
  .ac-actions { display: flex; justify-content: flex-end; gap: 0.4rem; border-top: 1px solid var(--color-ink-9); padding: 0.5rem 0.7rem; }
  .ac-btn { position: relative; border: 1px solid var(--color-ink-10); border-radius: 0.45rem; padding: 0.25rem 0.65rem; font-size: 0.72rem; font-weight: 600; color: var(--color-ink-15); }
  .ac-btn.primary { border-color: transparent; background: var(--color-ink-17); color: var(--color-ink-0); }
  .ac-btn.pressed { animation: ac-press 1900ms ease-in-out both; }
  .ac-btn .ac-pointer { animation: ac-point 1900ms ease-out both; }

  @keyframes ac-in { from { opacity: 0; transform: translateY(6px); } to { opacity: 1; transform: none; } }
  /* From the first To do slot to the second Review slot. */
  @keyframes ac-drag {
    from { transform: none; }
    15% { transform: translateY(-3px) rotate(-2deg); }
    to { transform: translate(calc(200% + 2 * var(--g)), calc(100% + var(--g))) rotate(-2deg); }
  }
  @keyframes ac-point { from { opacity: 0; transform: translate(1.5rem, 1rem); } 40% { opacity: 1; transform: none; } }
  @keyframes ac-press { 0%, 50% { transform: none; } 58% { transform: scale(0.94); } 70%, 100% { transform: none; } }
  /* Paused (or stepped by hand): show each step as it ends, not its first frame. */
  .ac.paused :global(*) { animation-delay: -60s !important; }
  @media (prefers-reduced-motion: reduce) {
    .ac-ex, .ac-ai, .ac-done, .ac-card, .ac-task, .ac-tip, .ac-btn, .ac-pointer { animation: none !important; }
    .ac-server code { transition: none; }
  }
</style>
