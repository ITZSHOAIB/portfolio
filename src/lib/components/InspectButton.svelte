<script lang="ts">
    import { cardId, type Card } from "$lib/content/connections";
    import { inspecting } from "$lib/inspect.svelte";

    // A card's way into the sidebar, on wide screens where the sidebar is beside it. Shown
    // with the card's outline, on hover or focus.
    let { card, top = "0.75rem", right = "0.75rem" }: { card: Card; top?: string; right?: string } = $props();
    const on = $derived(!!inspecting.picked && cardId(inspecting.picked) === cardId(card));
</script>

<button
    type="button"
    class="inspect"
    aria-pressed={on}
    style:top
    style:right
    onclick={() => {
        inspecting.pointed = false;
        inspecting.picked = on ? null : card;
    }}
>
    Inspect<span class="sr-only"> {card.title} in the sidebar</span>
</button>

<style>
    .inspect {
        position: absolute;
        z-index: 1;
        display: none;
        height: 1.5rem;
        align-items: center;
        cursor: pointer;
        padding: 0 0.5rem;
        border: 1px solid light-dark(rgb(0 0 0 / 0.1), rgb(255 255 255 / 0.14));
        border-radius: 0.375rem;
        background: light-dark(#fff, #1b1b1d);
        color: var(--accent-ink);
        font-size: 0.75rem;
        font-weight: 550;
        opacity: 0;
        transition: opacity 140ms;
    }
    @media (min-width: 64rem) {
        .inspect {
            display: inline-flex;
        }
    }
    :global(:is(article, .card-slot, .role):is(:hover, :focus-within)) > .inspect,
    .inspect[aria-pressed="true"] {
        opacity: 1;
    }
    .inspect:hover,
    .inspect[aria-pressed="true"] {
        border-color: var(--accent-ink);
    }
    .inspect:focus-visible {
        outline: 2px solid var(--accent-ink);
        outline-offset: 2px;
    }
</style>
