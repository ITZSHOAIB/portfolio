<script lang="ts">
    import { onMount, type Snippet } from "svelte";
    import { keys } from "$lib/shortcuts.svelte";
    import Key from "./Key.svelte";

    // The page's sections as a design tool's layers list: each a frame with its child count,
    // the one being read marked, and a click to jump there. It is the page's navigation on
    // wide screens, where the panel stays on screen.
    let {
        layers,
        control,
    }: {
        layers: { id: string; label: string; count?: number }[];
        /** Sits at the end of the heading row. */
        control?: Snippet;
    } = $props();

    // Before the page has scrolled (and on the server) the first section is the one in view.
    let reading = $state<string>();
    const current = $derived(reading ?? layers[0]?.id);

    onMount(() => {
        let frame = 0;
        // The section whose top has passed the upper third of the window is the one being
        // read; at the very bottom, the last one is.
        const update = () => {
            frame = 0;
            // Zoomed out to the board, nothing is being read.
            if (document.documentElement.classList.contains("boarding")) return;
            const line = innerHeight / 3;
            let at: string | undefined = layers[0]?.id;
            for (const { id } of layers) {
                const el = document.getElementById(id);
                if (el && el.getBoundingClientRect().top <= line) at = id;
            }
            if (innerHeight + scrollY >= document.documentElement.scrollHeight - 2) at = layers.at(-1)?.id;
            reading = at;
        };
        const queue = () => (frame ||= requestAnimationFrame(update));
        update();
        addEventListener("scroll", queue, { passive: true });
        addEventListener("resize", queue);
        return () => {
            cancelAnimationFrame(frame);
            removeEventListener("scroll", queue);
            removeEventListener("resize", queue);
        };
    });
</script>

<nav aria-labelledby="layers-title">
    <div class="group-label">
        <h2 id="layers-title">Layers</h2>
        {#if control}<span class="control">{@render control()}</span>{/if}
    </div>
    <ul class:keyed={keys.on}>
        {#each layers as layer, i (layer.id)}
            <li>
                <a href={`#${layer.id}`} aria-current={current === layer.id ? "location" : undefined}>
                    <!-- A frame's mark in a design tool: a # of crossing lines. -->
                    <svg viewBox="0 0 12 12" aria-hidden="true">
                        <path d="M4 1v10M8 1v10M1 4h10M1 8h10" />
                    </svg>
                    <span class="name">{layer.label}</span>
                    <span class="end">
                        {#if layer.count}<span class="count">{layer.count}</span>{/if}
                        <span class="key"><Key of={String(i + 1)} /></span>
                    </span>
                </a>
            </li>
        {/each}
        {#if keys.on}
            <!-- In the two-column list it takes the empty sixth place. -->
            <li class="hint">
                <button type="button" onclick={() => (keys.help = true)}>Press <Key of="?" said /> for shortcuts</button>
            </li>
        {/if}
    </ul>
</nav>

<style>
    h2 {
        font: inherit;
    }
    .control {
        margin: -0.4rem 0 -0.4rem auto;
    }
    ul {
        display: grid;
        gap: 0.125rem;
        margin: 0;
        padding: 0;
        list-style: none;
    }
    /* Short laptop screens: two columns, so the list takes three rows instead of five. */
    @media (min-width: 1024px) and (max-height: 860px) {
        ul {
            grid-template-columns: 1fr 1fr;
            column-gap: 1.5rem;
        }
        nav :global(.group-label) {
            margin-top: 1rem;
            padding-top: 0.75rem;
        }
    }
    a {
        display: flex;
        align-items: center;
        gap: 0.6rem;
        min-height: 1.75rem;
        padding: 0 0.6rem;
        margin: 0 -0.6rem;
        border-radius: 0.375rem;
        font-size: 0.875rem;
        color: var(--color-ink-14);
        transition:
            background-color 140ms,
            color 140ms;
    }
    a:hover {
        background: var(--color-control);
        color: var(--color-ink-17);
    }
    a:focus-visible {
        outline: 2px solid var(--accent-ink);
        outline-offset: 1px;
    }
    /* The section being read: selected like a layer, in the agent's selection colour. */
    a[aria-current] {
        background: color-mix(in oklab, var(--accent) 14%, transparent);
        color: var(--color-ink-17);
        font-weight: 550;
    }
    svg {
        width: 0.75rem;
        height: 0.75rem;
        flex: none;
        fill: none;
        stroke: var(--color-ink-11);
        stroke-width: 1.2;
    }
    a[aria-current] svg {
        stroke: var(--accent-ink);
    }
    .name {
        flex: 1;
        min-width: 0;
    }
    /* The counts give way to the keys while the list is being used. */
    .end {
        display: grid;
        justify-items: end;
        align-items: center;
    }
    .end > * {
        grid-area: 1 / 1;
        transition: opacity 140ms;
    }
    .key {
        display: grid;
        margin-right: -0.2rem;
        opacity: 0;
    }
    .keyed:has(a:focus-visible) .key {
        opacity: 1;
    }
    .keyed:has(a:focus-visible) .count {
        opacity: 0;
    }
    @media (hover: hover) {
        .keyed:hover .key {
            opacity: 1;
        }
        .keyed:hover .count {
            opacity: 0;
        }
    }
    .hint button {
        display: flex;
        min-height: 1.75rem;
        cursor: pointer;
        align-items: center;
        gap: 0.35rem;
        border-radius: 0.375rem;
        color: var(--color-ink-13);
        font-size: 0.75rem;
        white-space: nowrap;
        transition: color 140ms;
    }
    .hint button:hover {
        color: var(--color-ink-17);
    }
    .hint button:focus-visible {
        outline: 2px solid var(--accent-ink);
        outline-offset: 2px;
    }
    @media (min-height: 861px) {
        .hint {
            margin-top: 0.4rem;
        }
    }
    @media (hover: none) {
        .hint {
            display: none;
        }
        .keyed:has(a:focus-visible) .count {
            opacity: 1;
        }
    }
    @media (prefers-reduced-motion: reduce) {
        .end > * {
            transition: none;
        }
    }
    .count {
        font-family: var(--mono);
        font-size: 0.75rem;
        color: var(--color-ink-13);
    }
</style>
