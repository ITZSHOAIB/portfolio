<script lang="ts">
  import type { Snippet } from "svelte";
  import type { Actor, Frame, Shot } from "./kitchen";
  import { play } from "./kitchen";

  let {
    title,
    note,
    cast,
    frames,
    step,
    still,
    legend = [],
    width = 340,
    height = 210,
    backdrop,
  }: {
    title: string;
    note?: { text: string; tone?: "bad" | "good" };
    cast: Record<string, Actor>;
    frames: Frame[];
    step: number;
    still: boolean;
    // Pairs of [thing in the kitchen, what it stands for in an agent system].
    legend?: [string, string][];
    width?: number;
    height?: number;
    // Drawn behind the actors, given the current step: a set the figure draws itself.
    backdrop?: Snippet<[number]>;
  } = $props();

  const FLOOR = $derived(height - 28);
  const shots: Shot[] = $derived(play(cast, frames));
  const index = $derived(still ? shots.length - 1 : Math.max(0, Math.min(step, shots.length - 1)));
  const shot = $derived(shots[index]);

  const bubbleBox = (b: { x: number; text: string }) => {
    const w = b.text.length * 6.7 + 16;
    return { w, x: Math.min(Math.max(b.x - w / 2, 4), width - 4 - w) };
  };
  const tagWidth = (text = "") => text.length * 6.2 + 12;
</script>

{#snippet block(w: number, h: number, dark = false)}
  <rect x={-w / 2 + 4} y={-h / 2 + 4} width={w} height={h} fill={dark ? "url(#ks-adots)" : "url(#ks-dots)"} />
  <rect x={-w / 2} y={-h / 2} width={w} height={h} class={dark ? "ks-dark" : "ks-face"} />
{/snippet}

{#snippet icon(name: Actor["icon"])}
  {#if name === "grill"}
    <path d="M0 8c-6 0-8-5-5-10 1 3 3 3 3 1 0-4 2-7 5-9-1 4 4 6 4 11 0 4-3 7-7 7z" class="ks-flame" />
  {:else if name === "salad"}
    <circle cx="-4" cy="2" r="4" class="ks-leaf" /><circle cx="4" cy="2" r="4" class="ks-leaf" /><circle cx="0" cy="-3" r="4" class="ks-leaf" />
  {:else if name === "pastry"}
    <path d="M-7 7h14l-2-9h-10z" class="ks-cake" /><circle cx="0" cy="-5" r="2.5" class="ks-cherry" />
  {:else if name === "bar"}
    <path d="M-6-8h12l-6 8zM0 0v8M-4 8h8" class="ks-glass" />
  {:else if name === "wiring"}
    <path d="M2-9l-8 10h5l-2 8 8-10h-5z" class="ks-bolt" />
  {:else if name === "pipes"}
    <path d="M0-8c4 5 6 8 6 11a6 6 0 0 1-12 0c0-3 2-6 6-11z" class="ks-leaf" />
  {:else if name === "paint"}
    <path d="M-1-9h2v8h-2z" class="ks-glass" /><path d="M-5-1h10l-1 8h-8z" class="ks-flame" />
  {:else if name === "chair"}
    <path d="M-5-9v17M-5 1h10v7" class="ks-glass" />
  {/if}
{/snippet}

{#snippet food(kind: Actor["food"])}
  {#if kind === "steak"}
    <ellipse cx="0" cy="-4" rx="9" ry="4" class="ks-steak" />
  {:else if kind === "burnt"}
    <ellipse cx="0" cy="-4" rx="9" ry="4" class="ks-burnt" />
    <path d="M-4-10q-3-4 0-8M3-10q-3-4 0-8" class="ks-smoke" />
  {:else if kind === "salad" || kind === "nuts"}
    <circle cx="-5" cy="-4" r="3.5" class="ks-leaf" /><circle cx="5" cy="-4" r="3.5" class="ks-leaf" /><circle cx="0" cy="-6" r="3.5" class="ks-leaf" />
    {#if kind === "nuts"}<circle cx="-2" cy="-5" r="1.6" class="ks-nut" /><circle cx="3" cy="-7" r="1.6" class="ks-nut" />{/if}
  {:else if kind === "cake"}
    <path d="M-7-1h14l-3-9h-8z" class="ks-cake" /><circle cx="0" cy="-12" r="2" class="ks-cherry" />
  {/if}
{/snippet}

{#snippet halo(actor: Actor)}
  {#if actor.tone === "lit" || actor.tone === "bad" || actor.tone === "good"}
    {#if actor.kind === "station"}
      <rect x="-45" y="-24" width="94" height="52" class="ks-halo {actor.tone}" />
    {:else if actor.kind === "person"}
      <circle cx="0" cy="-10" r="32" class="ks-halo {actor.tone}" />
    {:else}
      <ellipse cx="0" cy="-4" rx="20" ry="12" class="ks-halo {actor.tone}" />
    {/if}
  {/if}
{/snippet}

<div class="ks">
  <span class="ks-plus tl"></span><span class="ks-plus tr"></span>
  <span class="ks-plus bl"></span><span class="ks-plus br"></span>

  <p class="ks-title">{title}</p>
  {#if note}<p class="ks-note {note.tone ?? 'good'}">{note.text}</p>{/if}

  <svg class="ks-stage" viewBox={`0 0 ${width} ${height}`} aria-hidden="true">
    <defs>
      <pattern id="ks-dots" width="4" height="4" patternUnits="userSpaceOnUse">
        <rect width="4" height="4" fill="#b9c6c0" /><circle cx="1.5" cy="1.5" r=".9" fill="#0a0b0b" />
      </pattern>
      <pattern id="ks-adots" width="4" height="4" patternUnits="userSpaceOnUse">
        <rect width="4" height="4" fill="#0a0b0b" /><circle cx="1.5" cy="1.5" r=".8" fill="#62bfa8" />
      </pattern>
    </defs>

    <!-- The floor, with the cover's ruler ticks under it. -->
    <line x1="0" y1={FLOOR} x2={width} y2={FLOOR} class="ks-floor" />
    {#each Array.from({ length: Math.floor(width / 8) + 1 }, (_, i) => i * 8) as x}
      <line x1={x} y1={FLOOR} x2={x} y2={FLOOR + (x % 40 === 0 ? 6 : 3)} class="ks-tick" />
    {/each}

    {@render backdrop?.(index)}

    {#each Object.entries(shot.actors) as [id, actor] (id)}
      <g
        class="ks-actor {actor.tone ?? ''}"
        class:hidden={actor.hidden}
        class:appear={actor.appear}
        style={`transform: translate(${actor.x}px, ${actor.y}px)`}
      >
        {@render halo(actor)}
        {#if actor.kind === "table"}
          <line x1="-30" y1="6" x2="-30" y2={FLOOR - actor.y} class="ks-leg" />
          <line x1="30" y1="6" x2="30" y2={FLOOR - actor.y} class="ks-leg" />
          {@render block(80, 12)}
        {:else if actor.kind === "pass"}
          <!-- The pass: a counter with a heat lamp, where plates wait to go out. -->
          <line x1="-44" y1="-20" x2="-44" y2="-100" class="ks-leg" />
          <line x1="44" y1="-20" x2="44" y2="-100" class="ks-leg" />
          <rect x="-50" y="-106" width="100" height="7" class="ks-dark" />
          <line x1="-44" y1="-96" x2="44" y2="-96" class="ks-lamp" />
          {@render block(104, 40)}
        {:else if actor.kind === "station"}
          {@render block(80, 38)}
          <g transform="translate(-24 0)">{@render icon(actor.icon)}</g>
          <text x="-10" y="4" class="ks-station-label">{actor.label}</text>
        {:else if actor.kind === "person"}
          <rect x="-12" y="-14" width="24" height="28" class="ks-body {actor.look}" />
          {#if actor.icon}<g transform="scale(0.8)">{@render icon(actor.icon)}</g>{/if}
          <circle cx="0" cy="-24" r="9" class="ks-head" />
          {#if actor.look === "chef"}
            <rect x="-8" y="-42" width="16" height="9" class="ks-hat" />
            <circle cx="-6" cy="-44" r="6" class="ks-hat" /><circle cx="6" cy="-44" r="6" class="ks-hat" /><circle cx="0" cy="-48" r="6.5" class="ks-hat" />
          {:else if actor.look === "cook"}
            <rect x="-8" y="-40" width="16" height="8" class="ks-hat" />
          {:else if actor.look === "hardhat"}
            <path d="M-10-27a10 10 0 0 1 20 0z" class="ks-hardhat" />
            <rect x="-13" y="-28" width="26" height="3" class="ks-hardhat" />
          {:else if actor.look === "waiter"}
            <path d="M-6-14l6 3-6 3zM6-14l-6 3 6 3z" class="ks-bow" />
          {/if}
        {:else if actor.kind === "ticket"}
          <rect x="-7" y="-9" width="14" height="18" class="ks-ticket" />
          <path d="M-4-4h8M-4 0h8M-4 4h5" class="ks-ticket-lines" />
        {:else if actor.kind === "plate"}
          <ellipse cx="0" cy="0" rx="15" ry="5" class="ks-plate" />
          {@render food(actor.food)}
        {:else if actor.kind === "tag"}
          <rect x={-tagWidth(actor.text) / 2} y="-8" width={tagWidth(actor.text)} height="15" class="ks-tag {actor.reply ?? ''}" />
          <text x="0" y="3" class="ks-tag-text {actor.reply ?? ''}">{actor.text}</text>
        {/if}
        {#if actor.label && (actor.kind === "table" || actor.kind === "pass" || actor.kind === "person")}
          <text x="0" y={FLOOR - actor.y + 17} class="ks-name">{actor.label}</text>
        {/if}
      </g>
    {/each}

    {#if !still}
      {#key index}
        {#each shot.bubbles as b}
          {@const box = bubbleBox(b)}
          <g class="ks-bubble {b.tone ?? ''}">
            <rect x={box.x} y={b.y - 30} width={box.w} height="22" />
            <path d={`M${b.x - 5} ${b.y - 8.5}L${b.x} ${b.y}L${b.x + 5} ${b.y - 8.5}`} />
            <text x={box.x + box.w / 2} y={b.y - 15}>{b.text}</text>
          </g>
        {/each}
      {/key}
    {/if}
  </svg>

  {#if legend.length}
    <ul class="ks-legend">
      {#each legend as [thing, means]}
        <li>{thing} <span aria-hidden="true">→</span> <b>{means}</b></li>
      {/each}
    </ul>
  {/if}

  {#if still}
    <ol class="ks-list">
      {#each shots as s}<li class={s.tone ?? ""}>{s.say}</li>{/each}
    </ol>
  {:else}
    <p class="ks-say {shot.tone ?? ''}">{#key index}<span>{shot.say}</span>{/key}</p>
  {/if}
</div>

<style>
  /* The blog cover's language: ink, hairlines, square corners, mono labels, cream blocks. */
  .ks {
    --ink: #0a0b0b;
    --line: #232928;
    --track: #34443d;
    --fg: #eef2f0;
    --muted: #8b9693;
    --accent: #62bfa8;
    --red: #e8836b;
    --mono: ui-monospace, SFMono-Regular, Menlo, monospace;
    position: relative;
    display: flex;
    flex-direction: column;
    min-width: 0;
    container-type: inline-size;
    border: 1px solid var(--line);
    background: var(--ink);
    padding: 0.9rem 0.9rem 0.75rem;
  }
  .ks p { margin: 0; }
  .ks-plus { position: absolute; width: 11px; height: 11px; margin: -6px 0 0 -6px; }
  .ks-plus::before, .ks-plus::after { content: ""; position: absolute; background: var(--muted); }
  .ks-plus::before { left: 5px; top: 0; width: 1px; height: 11px; }
  .ks-plus::after { top: 5px; left: 0; width: 11px; height: 1px; }
  .ks-plus.tl { left: 0; top: 0; } .ks-plus.tr { left: 100%; top: 0; }
  .ks-plus.bl { left: 0; top: 100%; } .ks-plus.br { left: 100%; top: 100%; }
  .ks-title { font-family: var(--mono); font-size: 0.68rem; letter-spacing: 0.06em; text-transform: uppercase; color: var(--muted); }
  .ks-note { margin-top: 0.15rem !important; font-family: var(--mono); font-size: 0.7rem; color: var(--accent); }
  .ks-note.bad { color: var(--red); }

  .ks-stage { display: block; width: 100%; height: auto; margin-top: 0.4rem; overflow: visible; font-family: var(--mono); }

  .ks-actor { transition: transform 650ms ease-in-out, opacity 300ms; }
  .ks-actor.appear { transition: opacity 300ms; }
  .ks-actor.hidden { opacity: 0; }
  .ks-actor.dim { opacity: 0.3; }

  .ks-face { fill: #f4f7f5; stroke: var(--ink); }
  .ks-dark { fill: #16201c; stroke: var(--accent); }
  .ks-leg, .ks-floor { stroke: var(--track); stroke-width: 1.5; }
  .ks-tick { stroke: var(--line); }
  .ks-lamp { stroke: #fde68a; stroke-width: 2; stroke-dasharray: 2 4; opacity: 0.7; }
  .ks-station-label { font-size: 11px; font-weight: 500; fill: var(--ink); }
  .ks-name { font-size: 11px; text-anchor: middle; fill: var(--muted); }

  .ks-head { fill: #f4f7f5; stroke: var(--ink); }
  .ks-body { fill: #e6ece9; stroke: var(--ink); }
  .ks-body.chef { fill: #f4f7f5; }
  .ks-body.waiter { fill: #16201c; stroke: var(--muted); }
  .ks-body.diner { fill: #b9c6c0; }
  .ks-hat { fill: #f4f7f5; stroke: var(--ink); }
  .ks-bow { fill: var(--red); }
  .ks-hardhat, .ks-bolt { fill: #fde68a; stroke: var(--ink); }

  .ks-ticket { fill: #f4f7f5; stroke: var(--ink); }
  .ks-ticket-lines { stroke: var(--muted); }
  .ks-plate { fill: #f4f7f5; stroke: var(--ink); }
  .ks-steak { fill: #b5452f; stroke: var(--ink); }
  .ks-burnt { fill: #2b2522; stroke: var(--red); }
  .ks-smoke { fill: none; stroke: var(--muted); stroke-linecap: round; }
  .ks-leaf { fill: var(--accent); stroke: #0f6e5c; }
  .ks-nut { fill: #a0673f; stroke: var(--ink); stroke-width: 0.5; }
  .ks-cake { fill: #f4f7f5; stroke: var(--ink); }
  .ks-cherry { fill: var(--red); }
  .ks-flame { fill: var(--red); stroke: #b5452f; }
  .ks-glass { fill: none; stroke: var(--ink); stroke-width: 1.5; }
  .ks-tag { fill: var(--accent); }
  .ks-tag-text { font-size: 10px; font-weight: 500; text-anchor: middle; fill: #04140f; }
  .ks-tag.ok, .ks-tag.bad { fill: #0a0b0b; stroke: var(--accent); stroke-width: 1.2; }
  .ks-tag.bad { stroke: #e8836b; }
  .ks-tag-text.ok { fill: var(--accent); }
  .ks-tag-text.bad { fill: #e8836b; }

  .ks-halo { fill: none; stroke: var(--accent); stroke-width: 1.5; stroke-dasharray: 4 3; }
  .ks-halo.bad { stroke: var(--red); }

  .ks-bubble { animation: ks-pop 300ms 200ms ease-out both; }
  .ks-bubble rect { fill: var(--ink); stroke: var(--fg); }
  .ks-bubble path { fill: var(--ink); stroke: var(--fg); stroke-linejoin: round; }
  .ks-bubble text { font-size: 11.5px; text-anchor: middle; fill: var(--fg); }
  .ks-bubble.bad rect, .ks-bubble.bad path { stroke: var(--red); }
  .ks-bubble.bad text { fill: var(--red); }
  .ks-bubble.good rect, .ks-bubble.good path { stroke: var(--accent); }
  .ks-bubble.good text { fill: var(--accent); }
  @keyframes ks-pop {
    from { opacity: 0; }
    to { opacity: 1; }
  }

  .ks-legend {
    display: flex;
    flex-wrap: wrap;
    gap: 0.3rem;
    margin: 0.5rem 0 0;
    padding: 0;
    list-style: none;
    font-family: var(--mono);
    font-size: 0.66rem;
    color: var(--muted);
  }
  .ks-legend li { margin: 0; border: 1px solid var(--line); padding: 0.1rem 0.4rem; line-height: 1.5; }
  .ks-legend b { font-weight: 500; color: var(--accent); }

  .ks-say {
    min-height: 2.6rem;
    margin-top: 0.6rem !important;
    border-top: 1px solid var(--line);
    padding-top: 0.6rem;
    font-size: 0.82rem;
    line-height: 1.45;
    color: #d4dbd8;
  }
  .ks-say span { display: block; animation: ks-pop 300ms ease-out both; }
  .ks-say.bad { color: var(--red); }
  .ks-say.good { color: var(--accent); }
  .ks-list {
    margin: 0.6rem 0 0;
    border-top: 1px solid var(--line);
    padding: 0.6rem 0 0 1.1rem;
    font-size: 0.8rem;
    line-height: 1.5;
    color: var(--muted);
  }
  .ks-list li.bad { color: var(--red); }
  .ks-list li.good { color: var(--accent); }
  /* Pausing stops the step timer, but a step's fade-in still has to finish, or Back and
     Next would land on a blank caption. */
  :global(.blog-figure.is-paused) .ks-bubble,
  :global(.blog-figure.is-paused) .ks-say span { animation-play-state: running !important; }

  /* In a narrow scene the drawing runs into the side padding, and its small labels grow
     a little, so they stay readable once the drawing is scaled down to phone width. */
  @container (max-width: 380px) {
    .ks { padding-inline: 0.6rem; }
    .ks-stage { width: calc(100% + 0.8rem); margin-inline: -0.4rem; }
    .ks-name, .ks-station-label { font-size: 12.5px; }
    .ks-tag-text { font-size: 11px; }
  }
  @media (prefers-reduced-motion: reduce) {
    .ks-actor { transition: none; }
    .ks-bubble, .ks-say span { animation: none; }
  }
</style>
