<script lang="ts">
    import { onMount } from "svelte";
    import Doodle from "./Doodle.svelte";
    import { curve, dashes, evenly, line, sparkle, type Pt, type Stroke } from "./ink";
    import { whenReady } from "./ready";

    // The empty foot of the panel: a paper plane that took off from the corner, with a
    // looping dashed trail, a cloud and a few sparkles. Hover makes the lines boil; a click
    // sends the plane round a loop-the-loop.

    const W = 320;
    const H = 210;
    const A: Pt = [18, 196]; // where the trail starts
    const B: Pt = [222, 84]; // the plane's tail
    const len = Math.hypot(B[0] - A[0], B[1] - A[1]);
    const dir: Pt = [(B[0] - A[0]) / len, (B[1] - A[1]) / len];
    const up: Pt = [dir[1], -dir[0]]; // perpendicular, towards the top of the drawing
    const angle = Math.atan2(dir[1], dir[0]);

    // The trail: a straight run, one full loop-the-loop that crosses itself, then on to
    // the plane. Points are dense so the dashes come out even.
    const at = (along: number, across: number): Pt => [A[0] + dir[0] * along + up[0] * across, A[1] + dir[1] * along + up[1] * across];
    const R = 26;
    const loopAt = len * 0.42;
    const trail: Pt[] = [
        ...evenly((t) => at(t * loopAt, Math.sin(t * Math.PI) * 6), 160),
        ...evenly((t) => {
            const phi = t * Math.PI * 2;
            return at(loopAt + R * Math.sin(phi), R * (1 - Math.cos(phi)));
        }, 260),
        ...evenly((t) => at(loopAt + t * (len - loopAt), -Math.sin(t * Math.PI) * 5), 140),
    ];

    // The plane, drawn nose-right at 1.3x and turned to fly along the trail.
    const place = ([x, y]: Pt): Pt => {
        const sx = x * 1.3;
        const sy = y * 1.3;
        return [
            B[0] + 16 * dir[0] + sx * Math.cos(angle) - sy * Math.sin(angle),
            B[1] + 16 * dir[1] + sx * Math.sin(angle) + sy * Math.cos(angle),
        ];
    };
    const plane = (pts: Pt[]) => pts.map(place);
    const nose: Pt = [46, 0];
    const wingTip: Pt = [-22, -24];
    const fold: Pt = [-4, 1];
    const keel: Pt = [-14, 18];

    // A cloud: a flat base, then three bumps back over the top.
    const arc = (cx: number, cy: number, r: number, from: number, to: number) =>
        curve((t) => [cx + r * Math.cos(from + (to - from) * t), cy + r * Math.sin(from + (to - from) * t)], 16);
    const cloud: Pt[] = [
        ...line([52, 70], [108, 70], 0.6, 10),
        ...arc(100, 63, 8, Math.PI / 2, -Math.PI / 2 - 0.4),
        ...arc(82, 56, 12, -0.2, -Math.PI - 0.1),
        ...arc(61, 63, 8, -0.6, -Math.PI * 1.45),
    ];

    const strokes: Stroke[] = [
        ...dashes(trail, 9, 7).map((points) => ({ points, size: 2.1, group: "trail" })),
        { points: plane([...line(nose, wingTip, 1, 10), ...line(wingTip, fold, -1, 8), ...line(fold, nose, 0.5, 10)]), size: 3, group: "plane" },
        { points: plane([...line(fold, keel, 0.5, 8), ...line(keel, nose, -1, 10)]), size: 3, group: "plane" },
        { points: plane(line(fold, [12, 7], 0.3, 6)), size: 2.2, group: "plane" },
        { points: cloud, size: 2, group: "cloud" },
        { points: sparkle(300, 30, 10), size: 1.8, accent: true, group: "spark" },
        { points: sparkle(298, 104, 6), size: 1.6, group: "spark" },
        { points: sparkle(150, 26, 5), size: 1.5, group: "spark" },
    ];
    const planeCenter = place([10, 0]);

    let host: HTMLDivElement;
    let start = $state(false);
    let hover = $state(false);
    let looping = $state(false);

    onMount(() => whenReady(host, () => (start = true)));

    function loop() {
        if (looping || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
        looping = true;
        setTimeout(() => (looping = false), 1100);
    }
</script>

<!-- Decorative: nothing here carries information, so it stays out of the accessibility
     tree and the tab order; the loop is a pointer-only flourish. -->
<!-- svelte-ignore a11y_no_static_element_interactions, a11y_click_events_have_key_events -->
<div
    class="plane"
    class:drawn={start}
    class:looping
    bind:this={host}
    style:--ox={`${planeCenter[0]}px`}
    style:--oy={`${planeCenter[1] - 40}px`}
    onpointerenter={() => (hover = true)}
    onpointerleave={() => (hover = false)}
    onclick={loop}
    aria-hidden="true"
>
    <Doodle {strokes} width={W} height={H} {start} boil={hover || looping} pace={1100} class="h-full w-auto max-w-full" />
</div>

<style>
    .plane {
        height: 100%;
        max-height: 13.5rem;
        cursor: pointer;
        -webkit-tap-highlight-color: transparent;
    }
    .plane :global(.g-plane) {
        fill: var(--color-ink-16);
        transform-box: view-box;
        transform-origin: var(--ox) var(--oy);
    }
    .plane.drawn :global(.g-plane) {
        animation: bob 3.2s ease-in-out 1.4s infinite;
    }
    .plane.looping :global(.g-plane) {
        animation:
            bob 3.2s ease-in-out infinite,
            loop 1s cubic-bezier(0.55, 0, 0.3, 1);
    }
    .plane :global(.g-trail) {
        fill: var(--color-ink-11);
    }
    .plane :global(.g-spark path) {
        transform-box: fill-box;
        transform-origin: center;
        transition: scale 260ms cubic-bezier(0.34, 1.56, 0.64, 1);
    }
    .plane:hover :global(.g-spark path) {
        scale: 1.25;
    }
    .plane.drawn :global(.g-cloud) {
        animation: drift 9s ease-in-out infinite;
    }
    @keyframes bob {
        50% {
            translate: 2px -5px;
        }
    }
    @keyframes loop {
        to {
            rotate: -360deg;
        }
    }
    @keyframes drift {
        50% {
            translate: 6px 0;
        }
    }
    @media (prefers-reduced-motion: reduce) {
        .plane :global(*) {
            animation: none !important;
            transition: none !important;
        }
    }
</style>
