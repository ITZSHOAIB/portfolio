<script lang="ts">
    import { keys } from "$lib/shortcuts.svelte";

    // The single key that does the same as the control it sits on. It goes away on touch
    // screens and when the single keys are turned off.
    let {
        of,
        said = false,
        main = false,
    }: {
        of: string;
        /** Part of a sentence, so read out too; otherwise it is only for the eye. */
        said?: boolean;
        /** Part of Ctrl or ⌘ + K: brighter, and it always works, so it always shows. */
        main?: boolean;
    } = $props();
</script>

{#if keys.on || main}<kbd class:main aria-hidden={!said}>{of}</kbd>{/if}

<style>
    kbd {
        display: inline-grid;
        min-width: 1.125rem;
        height: 1.125rem;
        flex: none;
        place-items: center;
        padding: 0 0.2rem;
        border: 1px solid var(--color-ink-9);
        border-radius: var(--radius-sm);
        color: var(--color-ink-14);
        font-family: var(--font-sans, inherit);
        font-size: 0.6875rem;
        font-weight: 450;
        line-height: 1;
    }
    .main {
        min-width: 1.375rem;
        height: 1.375rem;
        padding: 0 0.35rem;
        border-color: var(--color-ink-11);
        background: var(--color-control);
        color: var(--color-ink-17);
        font-size: 0.75rem;
        font-weight: 500;
    }
    @media (hover: none) {
        kbd {
            display: none;
        }
    }
</style>
