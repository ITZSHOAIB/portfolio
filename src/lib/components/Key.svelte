<script lang="ts">
    import { keys } from "$lib/shortcuts.svelte";

    // The single key that does the same as the control it sits on. It goes away on touch
    // screens and when the single keys are turned off.
    let {
        of,
        said = false,
    }: {
        of: string;
        /** Part of a sentence, so read out too; otherwise it is only for the eye. */
        said?: boolean;
    } = $props();
</script>

{#if keys.on}<kbd aria-hidden={!said}>{of}</kbd>{/if}

<style>
    kbd {
        display: inline-grid;
        min-width: 1.125rem;
        height: 1.125rem;
        flex: none;
        place-items: center;
        padding: 0 0.2rem;
        border: 1px solid var(--color-ink-9);
        border-radius: 0.25rem;
        color: var(--color-ink-14);
        font-family: var(--font-sans, inherit);
        font-size: 0.6875rem;
        font-weight: 450;
        line-height: 1;
    }
    @media (hover: none) {
        kbd {
            display: none;
        }
    }
</style>
