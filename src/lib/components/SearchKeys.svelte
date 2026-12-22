<script lang="ts">
    import { onMount } from "svelte";
    import { isMac } from "$lib/shortcuts.svelte";
    import Key from "./Key.svelte";

    // Ctrl K, or ⌘ K on a Mac: the main shortcut, so its keys stand out more than the rest.
    let mac = $state(false);
    onMount(() => {
        mac = isMac();
    });
</script>

<span class="keys"><Key of={mac ? "⌘" : "Ctrl"} main /><Key of="K" main /></span>

<style>
    .keys {
        display: inline-flex;
        flex: none;
        gap: 0.2rem;
    }
</style>
