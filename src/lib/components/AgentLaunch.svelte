<script lang="ts">
    import { Search } from "@lucide/svelte";
    import SearchKeys from "./SearchKeys.svelte";

    // What opens the agent's command bar: a search field at the top of the canvas on wide
    // screens, a button in the header on narrow ones. The agent's cursor leaves from its icon.
    let { label, rest = "", field = false, onOpen }: { label: string; /** The end of the label, which the narrowest phones have no room to show. */ rest?: string; field?: boolean; onOpen: () => void } = $props();
</script>

<button type="button" class="agent-launch" class:field aria-haspopup="dialog" onclick={onOpen}>
    <Search size={15} strokeWidth={1.9} aria-hidden="true" />
    <span>{label}{#if rest}<span class="max-[359px]:sr-only">{` ${rest}`}</span>{/if}</span>
    {#if field}<span class="end"><SearchKeys /></span>{/if}
</button>

<style>
    .agent-launch {
        display: inline-flex;
        height: 2rem;
        align-items: center;
        gap: 0.45rem;
        cursor: pointer;
        padding: 0 0.7rem;
        border: 1px solid var(--color-ink-9);
        border-radius: var(--radius-md);
        color: var(--color-ink-17);
        font-size: 0.875rem;
        font-weight: 550;
        white-space: nowrap;
        transition:
            background-color 150ms,
            border-color 150ms;
    }
    .agent-launch:hover {
        border-color: var(--color-ink-11);
        background: var(--color-control);
    }
    .agent-launch:focus-visible {
        outline: 1.5px solid var(--accent-ink);
        outline-offset: -1px;
    }
    .agent-launch > :global(svg) {
        flex: none;
        color: var(--color-ink-14);
    }
    .field {
        width: 100%;
        height: 2.25rem;
        gap: 0.65rem;
        padding: 0 0.4rem 0 0.75rem;
        background: var(--color-inset);
        color: var(--color-ink-14);
        font-weight: 450;
    }
    .end {
        display: flex;
        margin-left: auto;
    }
</style>
