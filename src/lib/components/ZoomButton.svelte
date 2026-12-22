<script lang="ts">
    import { Maximize, Minimize } from "@lucide/svelte";

    // Zooms the page out to the board and back, with the current size.
    let {
        out,
        percent,
        icon = false,
        onToggle,
        onNear,
    }: {
        out: boolean;
        percent: number;
        /** Only the icon, for the phone's header. */
        icon?: boolean;
        onToggle: () => void;
        /** About to be pressed: time to load what the board will show. */
        onNear?: () => void;
    } = $props();
    const label = $derived(out ? "Zoom in" : "Zoom out");
    const Icon = $derived(out ? Maximize : Minimize);
</script>

<button type="button" class="zoom" class:icon aria-label={icon ? label : undefined} title={icon ? label : undefined} onclick={onToggle} onpointerenter={onNear} onfocus={onNear}>
    <Icon size={icon ? 16 : 13} strokeWidth={1.75} aria-hidden="true" />
    {#if !icon}{label} <span class="n" aria-hidden="true">{percent}%</span>{/if}
</button>

<style>
    .zoom {
        display: inline-flex;
        height: 1.75rem;
        cursor: pointer;
        align-items: center;
        gap: 0.4rem;
        padding: 0 0.55rem;
        border: 1px solid var(--color-ink-9);
        border-radius: 0.375rem;
        color: var(--color-ink-16);
        font-family: var(--font-sans, inherit);
        font-size: 0.75rem;
        transition:
            border-color 140ms,
            background-color 140ms;
    }
    .zoom:hover {
        border-color: var(--color-ink-11);
        background: var(--color-control);
        color: var(--color-ink-17);
    }
    .zoom:focus-visible {
        outline: 2px solid var(--accent-ink);
        outline-offset: 2px;
    }
    .zoom.icon {
        width: 2rem;
        height: 2rem;
        justify-content: center;
        padding: 0;
        border: 0;
    }
    .n {
        min-width: 2.2rem;
        color: var(--color-ink-13);
        font-family: var(--mono, monospace);
        font-variant-numeric: tabular-nums;
        text-align: right;
    }
</style>
