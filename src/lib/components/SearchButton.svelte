<script lang="ts">
    import { Search } from "@lucide/svelte";
    import { search } from "$lib/shortcuts.svelte";
    import SearchKeys from "./SearchKeys.svelte";

    // Opens the search from a page's header, with the key that does the same.
</script>

<button type="button" class="site-search" aria-haspopup="dialog" onclick={search}>
    <Search size={16} strokeWidth={2} aria-hidden="true" />
    <span class="sr-only">Search the site</span>
    <span class="end" aria-hidden="true"><SearchKeys /></span>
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
        border-radius: var(--radius-md);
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
    .end {
        display: flex;
    }
    @media (hover: none), (max-width: 40rem) {
        .end {
            display: none;
        }
    }
</style>
