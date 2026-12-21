<script lang="ts">
    import AgentCursor from "$lib/components/AgentCursor.svelte";
    import Home from "../../+page.svelte";
    import type { PageData } from "../../$types";

    let { data }: { data: PageData } = $props();
</script>

<svelte:head>
    <meta name="robots" content="noindex, nofollow" />
</svelte:head>

<!-- The agent's vocabulary used across the page: the sidebar is a panel, the content
     column is a canvas, sections are named frames, and hovering anything draws the same
     outline the agent uses to select. -->
<div class="canvas">
    <Home {data} />
    <AgentCursor
        openToWorkText={data.site.features.openToWork ? data.site.openToWorkText : undefined}
    />
</div>

<style>
    /* Dark goes a touch warmer (stone, not zinc); light keeps the current values. */
    .canvas {
        --color-ink-0: light-dark(#ffffff, #0c0b0a);
        --color-ink-1: light-dark(#fcfcfc, #0f0e0d);
        --color-ink-2: light-dark(#fafafa, #11100f);
        --color-ink-3: light-dark(#f8f8f9, #151413);
        --color-ink-4: light-dark(#f4f4f5, #191716);
        --color-ink-5: light-dark(#f2f2f4, #1c1b19);
        --color-ink-6: light-dark(#ededf0, #201e1c);
        --color-ink-7: light-dark(#e9e9ec, #242220);
        --color-ink-8: light-dark(#e6e6e9, #282624);
        --color-ink-9: light-dark(#e4e4e7, #2e2b29);
        --color-ink-10: light-dark(#d4d4d8, #423e3b);
        --color-ink-11: light-dark(#a1a1aa, #56524e);
        --color-ink-12: light-dark(#71717a, #8b8580);
        --color-ink-13: light-dark(#63636b, #918b86);
        --color-ink-14: light-dark(#52525b, #a8a29d);
        --color-ink-15: light-dark(#3f3f46, #d7d3d0);
        --color-ink-16: light-dark(#27272a, #e8e5e2);
        --color-ink-17: light-dark(#09090b, #faf9f7);
        --color-ink-18: light-dark(#000000, #ffffff);
        /* The roles point at the ink steps, so they are restated here to pick up the new ones. */
        --color-page: var(--color-ink-0);
        --color-inset: var(--color-ink-1);
        --color-surface: var(--color-ink-3);
        --color-surface-hover: var(--color-ink-4);
        --color-control: var(--color-ink-5);
        --color-control-hover: var(--color-ink-7);
        --mono: ui-monospace, "SF Mono", "Cascadia Code", Menlo, monospace;
        --dot: light-dark(rgb(0 0 0 / 0.1), rgb(255 255 255 / 0.075));
    }

    /* Overscroll and the area outside the wrapper match the warmer page. */
    :global(html:has(.canvas)) {
        background: light-dark(#ffffff, #0c0b0a);
    }

    /* The canvas: a quiet dot grid behind the content column only. Cards keep their own
       surface, so they sit on it like objects. */
    .canvas :global(main > section.min-w-0) {
        background-image: radial-gradient(circle at 1px 1px, var(--dot) 1px, transparent 1.4px);
        background-size: 22px 22px;
    }

    /* Sections are named frames: the small all-caps eyebrow becomes a frame label. */
    .canvas :global(section[id] > div:first-child > p:first-child),
    .canvas :global(aside p.text-xs.uppercase) {
        display: flex;
        align-items: center;
        gap: 0.4rem;
        height: fit-content;
        font-family: var(--mono);
        font-size: 0.75rem;
        font-weight: 500;
        letter-spacing: 0;
        text-transform: none;
        color: var(--color-ink-13);
    }
    .canvas :global(section[id] > div:first-child > p:first-child::before),
    .canvas :global(aside p.text-xs.uppercase::before) {
        content: "#";
        color: var(--color-ink-11);
    }
    .canvas :global(section[id]:hover > div:first-child > p:first-child),
    .canvas :global(section[id]:hover > div:first-child > p:first-child::before) {
        color: var(--accent);
    }

    /* Hover draws the agent's selection outline, so the reader and the agent point at
       things the same way. */
    .canvas :global(main > section :is(a, article).rounded-lg),
    .canvas :global(#work article),
    .canvas :global(#experience summary) {
        outline: 1.5px solid transparent;
        outline-offset: 3px;
        transition:
            outline-color 160ms,
            border-color 160ms,
            background-color 160ms;
    }
    /* Rows inside a clipped list draw the outline inside themselves. */
    .canvas :global(#experience summary),
    .canvas :global(#work .divide-y > article) {
        outline-offset: -4px;
        border-radius: 0.6rem;
    }
    .canvas :global(main > section :is(a, article).rounded-lg:hover),
    .canvas :global(#work article:hover),
    .canvas :global(#experience summary:hover) {
        outline-color: var(--accent);
    }

    /* Figures read like measurements: the number, then a mono label on a short rule. */
    .canvas :global(#work dl dt) {
        display: flex;
        align-items: center;
        gap: 0.45rem;
        font-family: var(--mono);
        font-size: 0.6875rem;
        letter-spacing: 0;
        color: var(--color-ink-13);
    }
    .canvas :global(#work dl dt::before) {
        content: "";
        flex: none;
        width: 0.75rem;
        border-top: 1px solid var(--color-ink-11);
    }
    .canvas :global(#projects .text-xs.text-ink-12) {
        font-family: var(--mono);
        font-size: 0.6875rem;
    }

    @media (prefers-reduced-motion: reduce) {
        .canvas :global(*) {
            transition: none !important;
        }
    }
</style>
