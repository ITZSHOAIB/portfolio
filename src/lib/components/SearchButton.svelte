<script lang="ts">
    import { onMount } from "svelte";
    import { Search } from "@lucide/svelte";
    import { isMac, search } from "$lib/shortcuts.svelte";

    // Opens the search from a page's header, with the key that does the same.
    let mac = $state(false);
    onMount(() => {
        mac = isMac();
    });
</script>

<button type="button" class="site-search" aria-label="Search the site" aria-haspopup="dialog" onclick={search}>
    <Search size={16} strokeWidth={2} aria-hidden="true" />
    <kbd aria-hidden="true">{mac ? "⌘K" : "Ctrl K"}</kbd>
</button>

<style>
    .site-search {
        display: inline-flex;
        min-height: 1.75rem;
        min-width: 1.75rem;
        cursor: pointer;
        align-items: center;
        justify-content: center;
        gap: 0.4rem;
        border-radius: 0.375rem;
        color: var(--color-ink-14);
        transition: color 150ms;
    }
    .site-search:hover {
        color: var(--color-ink-17);
    }
    .site-search:focus-visible {
        outline: 2px solid var(--accent-ink);
        outline-offset: 2px;
    }
    kbd {
        font-family: inherit;
        font-size: 0.75rem;
    }
    @media (hover: none), (max-width: 40rem) {
        kbd {
            display: none;
        }
    }
</style>
