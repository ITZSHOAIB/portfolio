<script lang="ts">
    import { Frame, ScrollText } from "@lucide/svelte";
    import Key from "./Key.svelte";

    // Between the page and the same page as a canvas.
    let {
        open,
        icon = false,
        onToggle,
        onNear,
    }: {
        open: boolean;
        /** Only the icon, for the phone's header. */
        icon?: boolean;
        onToggle: () => void;
        /** About to be pressed: time to get the canvas ready. */
        onNear?: () => void;
    } = $props();
    const label = $derived(open ? "Page view" : "Canvas view");
    const Icon = $derived(open ? ScrollText : Frame);
</script>

<button type="button" class="view" class:icon aria-label={icon ? label : undefined} title={icon ? label : undefined} onclick={onToggle} onpointerenter={onNear} onfocus={onNear}>
    <Icon size={icon ? 16 : 13} strokeWidth={1.75} aria-hidden="true" />
    {#if !icon}{label}<Key of="C" />{/if}
</button>

<style>
    .view {
        display: inline-flex;
        height: 1.75rem;
        cursor: pointer;
        align-items: center;
        gap: 0.4rem;
        padding: 0 0.3rem 0 0.55rem;
        border: 1px solid var(--color-ink-9);
        border-radius: var(--radius-md);
        color: var(--color-ink-16);
        font-family: var(--font-sans, inherit);
        font-size: 0.75rem;
        transition:
            border-color 140ms,
            background-color 140ms;
    }
    /* No keycap to make room for. */
    .view:not(:has(kbd)) {
        padding-right: 0.55rem;
    }
    @media (hover: none) {
        .view {
            padding-right: 0.55rem;
        }
    }
    .view:hover {
        border-color: var(--color-ink-11);
        background: var(--color-control);
        color: var(--color-ink-17);
    }
    .view:focus-visible {
        outline: 2px solid var(--accent-ink);
        outline-offset: 2px;
    }
    .view.icon {
        width: 2rem;
        height: 2rem;
        justify-content: center;
        padding: 0;
        border: 0;
    }
    /* CANVAS_ROOM in board.ts, the other way round. */
    @media (max-width: 47.99rem), (max-height: 29.99rem) {
        .view {
            display: none;
        }
    }
</style>
