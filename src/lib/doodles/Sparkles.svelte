<script lang="ts">
    import { onMount } from "svelte";
    import Doodle from "./Doodle.svelte";
    import { line, sparkle, type Stroke } from "./ink";
    import { whenReady } from "./ready";

    // A little burst of sparkles beside something (the name): one accent sparkle, a small
    // one, and three quick strokes. Boils and twinkles while `hover` is on.
    let { hover = false, class: className = "" }: { hover?: boolean; class?: string } = $props();

    const strokes: Stroke[] = [
        { points: sparkle(26, 16, 10), size: 1.9, accent: true },
        { points: sparkle(9, 33, 5), size: 1.5 },
        { points: line([40, 30], [47, 34], 0.3, 6), size: 1.6 },
        { points: line([38, 38], [43, 44], 0.3, 6), size: 1.6 },
        { points: line([42, 22], [49, 22], 0.2, 6), size: 1.6 },
    ];

    let host: HTMLSpanElement;
    let start = $state(false);
    onMount(() => whenReady(host, () => (start = true)));
</script>

<span class={["sparkles", className]} class:hover bind:this={host} aria-hidden="true">
    <Doodle {strokes} width={52} height={48} {start} boil={hover} pace={700} class="h-full w-full" />
</span>

<style>
    .sparkles {
        display: block;
        pointer-events: none;
    }
    .sparkles :global(path) {
        transform-box: fill-box;
        transform-origin: center;
        transition: scale 280ms cubic-bezier(0.34, 1.56, 0.64, 1), rotate 280ms ease-out;
    }
    .sparkles.hover :global(path:first-child) {
        scale: 1.3;
        rotate: 20deg;
    }
    @media (prefers-reduced-motion: reduce) {
        .sparkles :global(path) {
            transition: none;
        }
    }
</style>
