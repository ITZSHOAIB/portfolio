<script lang="ts">
    import { onMount } from "svelte";
    import Doodle from "./Doodle.svelte";
    import { dashes, evenly, sparkle, type Stroke } from "./ink";
    import { balloon, bird, cloud } from "./shapes";
    import { whenReady } from "./ready";

    // A striped hot-air balloon that drifted up a dashed path from the panel's edge,
    // between two clouds, with a few birds. It bobs and sways; hover makes the lines
    // boil; a click lets it rise and float back down.

    const W = 320;
    const H = 250;

    // The path it drifted up: from past the left edge, a lazy S up to the basket.
    const path = evenly((t) => [-30 + t * 228, 238 - t * 62 - Math.sin(t * Math.PI * 2) * 20], 500);

    const strokes: Stroke[] = [
        { points: cloud(22, 70, 1.15), size: 2, group: "cloud-a" },
        { points: cloud(250, 176, 0.85), size: 1.9, group: "cloud-b" },
        ...dashes(path, 9, 7).map((points) => ({ points, size: 2, group: "path" })),
        ...balloon(204, 74),
        { points: bird(96, 118, 1.1), size: 1.7, group: "birds" },
        { points: bird(114, 108, 0.9), size: 1.6, group: "birds" },
        { points: bird(106, 132, 0.75), size: 1.5, group: "birds" },
        { points: sparkle(292, 30, 9), size: 1.8, accent: true, group: "spark" },
        { points: sparkle(128, 22, 5), size: 1.5, group: "spark" },
    ];

    let host: HTMLDivElement;
    let start = $state(false);
    let hover = $state(false);
    let rising = $state(false);

    onMount(() => whenReady(host, () => (start = true)));

    function rise() {
        if (rising || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
        rising = true;
        setTimeout(() => (rising = false), 2000);
    }
</script>

<!-- Decorative: out of the accessibility tree and the tab order; the rise is a
     pointer-only flourish. -->
<!-- svelte-ignore a11y_no_static_element_interactions, a11y_click_events_have_key_events -->
<div
    class="balloon"
    class:drawn={start}
    class:rising
    bind:this={host}
    onpointerenter={() => (hover = true)}
    onpointerleave={() => (hover = false)}
    onclick={rise}
    aria-hidden="true"
>
    <Doodle {strokes} width={W} height={H} {start} boil={hover || rising} pace={1300} class="h-full w-auto max-w-full" />
</div>

<style>
    .balloon {
        height: 100%;
        max-height: 15rem;
        cursor: pointer;
        -webkit-tap-highlight-color: transparent;
    }
    .balloon :global(.g-balloon) {
        fill: var(--color-ink-16);
        transform-box: view-box;
        transform-origin: 204px 32px;
    }
    .balloon :global(.g-path) {
        fill: var(--color-ink-11);
    }
    .balloon.drawn :global(.g-balloon) {
        animation: sway 4.6s ease-in-out 1.6s infinite;
    }
    .balloon.rising :global(.g-balloon) {
        animation: rise 2s cubic-bezier(0.45, 0, 0.3, 1);
    }
    .balloon.drawn :global(.g-cloud-a) {
        animation: drift 10s ease-in-out infinite;
    }
    .balloon.drawn :global(.g-cloud-b) {
        animation: drift 8s ease-in-out infinite reverse;
    }
    .balloon.drawn :global(.g-birds) {
        animation: glide 6s ease-in-out infinite;
    }
    .balloon :global(.g-spark path) {
        transform-box: fill-box;
        transform-origin: center;
        transition: scale 260ms cubic-bezier(0.34, 1.56, 0.64, 1);
    }
    .balloon:hover :global(.g-spark path) {
        scale: 1.25;
    }
    @keyframes sway {
        25% {
            translate: 0 -5px;
            rotate: 2deg;
        }
        75% {
            translate: 0 2px;
            rotate: -2deg;
        }
    }
    @keyframes rise {
        45% {
            translate: 0 -46px;
            rotate: -3deg;
        }
        70% {
            translate: 0 -40px;
            rotate: 2deg;
        }
    }
    @keyframes drift {
        50% {
            translate: 8px 0;
        }
    }
    @keyframes glide {
        50% {
            translate: -6px -4px;
        }
    }
    @media (prefers-reduced-motion: reduce) {
        .balloon :global(*) {
            animation: none !important;
            transition: none !important;
        }
    }
</style>
