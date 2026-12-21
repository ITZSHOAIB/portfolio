<script lang="ts">
    import { onMount } from "svelte";
    import Doodle from "./Doodle.svelte";
    import { curve, dashes, evenly, line, sparkle, type Pt, type Stroke } from "./ink";
    import { whenReady } from "./ready";

    // A striped hot-air balloon that drifted up a dashed path from the panel's edge,
    // between two clouds, with a few birds. It bobs and sways; hover makes the lines
    // boil; a click lets it rise and float back down.

    const W = 320;
    const H = 250;
    const C: Pt = [204, 74]; // the envelope's centre
    const R = 42;
    const neckL: Pt = [192, 134];
    const neckR: Pt = [216, 134];

    // The envelope: round over the top, tapering to the neck on both sides.
    const from = Math.PI * 0.78;
    const to = Math.PI * 2.22;
    const envelope: Pt[] = [
        ...line(neckL, [C[0] + R * Math.cos(from), C[1] + R * Math.sin(from)], 3, 10),
        ...curve((t) => {
            const a = from + t * (to - from);
            return [C[0] + R * Math.cos(a), C[1] + R * Math.sin(a)];
        }, 60),
        ...line([C[0] + R * Math.cos(to), C[1] + R * Math.sin(to)], neckR, 3, 10),
        ...line(neckR, neckL, 0.4, 8),
    ];
    // Gores: curves from the crown to the neck, bowing out with the envelope.
    const top: Pt = [C[0], C[1] - R];
    const gore = (bow: number, end: Pt) =>
        curve((t) => [top[0] + (end[0] - top[0]) * t + Math.sin(t * Math.PI) * bow, top[1] + (end[1] - top[1]) * t], 26);

    const basketTop = 150;
    const basket: Pt[] = [
        ...line([194, basketTop], [214, basketTop], 0.3, 6),
        ...line([214, basketTop], [212, basketTop + 15], 0.2, 5),
        ...line([212, basketTop + 15], [196, basketTop + 15], 0.3, 6),
        ...line([196, basketTop + 15], [194, basketTop], 0.2, 5),
    ];

    const arc = (cx: number, cy: number, r: number, a0: number, a1: number) =>
        curve((t) => [cx + r * Math.cos(a0 + (a1 - a0) * t), cy + r * Math.sin(a0 + (a1 - a0) * t)], 16);
    const cloudAt = (x: number, y: number, s: number): Pt[] =>
        [
            ...line([0, 0], [56, 0], 0.6, 10),
            ...arc(48, -7, 8, Math.PI / 2, -Math.PI / 2 - 0.4),
            ...arc(30, -14, 12, -0.2, -Math.PI - 0.1),
            ...arc(9, -7, 8, -0.6, -Math.PI * 1.45),
        ].map(([px, py]) => [x + px * s, y + py * s]);

    // A bird: two small wing arcs meeting at the body.
    const bird = (x: number, y: number, s: number): Pt[] => [
        ...curve((t) => [x - 7 * s + 7 * s * t, y - Math.sin(t * Math.PI) * 3.5 * s + t * 1.5 * s], 10),
        ...curve((t) => [x + 7 * s * t, y + 1.5 * s - t * 1.5 * s - Math.sin(t * Math.PI) * 3.5 * s], 10),
    ];

    // The path it drifted up: from past the left edge, a lazy S up to the basket.
    const path = evenly((t) => [-30 + t * 228, 238 - t * 62 - Math.sin(t * Math.PI * 2) * 20], 500);

    const strokes: Stroke[] = [
        { points: cloudAt(22, 70, 1.15), size: 2, group: "cloud-a" },
        { points: cloudAt(250, 176, 0.85), size: 1.9, group: "cloud-b" },
        ...dashes(path, 9, 7).map((points) => ({ points, size: 2, group: "path" })),
        { points: envelope, size: 2.8, group: "balloon" },
        { points: gore(0, [C[0], neckL[1]]), size: 2.4, accent: true, group: "balloon" },
        { points: gore(-26, neckL), size: 2.1, group: "balloon" },
        { points: gore(26, neckR), size: 2.1, group: "balloon" },
        { points: line(neckL, [195, basketTop], 0.2, 6), size: 1.7, group: "balloon" },
        { points: line(neckR, [213, basketTop], -0.2, 6), size: 1.7, group: "balloon" },
        { points: basket, size: 2.4, group: "balloon" },
        { points: line([197, basketTop + 7], [211, basketTop + 7], 0.3, 6), size: 1.5, group: "balloon" },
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
