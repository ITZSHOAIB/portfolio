<script lang="ts">
    import { onMount } from "svelte";
    import Doodle from "./Doodle.svelte";
    import { curve, dashes, evenly, line, sparkle, type Pt, type Stroke } from "./ink";
    import { whenReady } from "./ready";

    // A small ringed planet with a rocket on a dashed orbit around it, a crescent moon and
    // a few sparkles. The rocket goes round on its own and slips behind the planet on the
    // far side; hover makes the lines boil; a click sends it round a fast lap.

    const W = 320;
    const H = 240;
    const P: Pt = [150, 136]; // the planet's centre
    const PR = 32;

    const tilt = (deg: number) => (deg * Math.PI) / 180;
    const ellipse = (rx: number, ry: number, rot: number) => (t: number): Pt => {
        const x = rx * Math.cos(t);
        const y = ry * Math.sin(t);
        return [P[0] + x * Math.cos(rot) - y * Math.sin(rot), P[1] + x * Math.sin(rot) + y * Math.cos(rot)];
    };
    const inside = ([x, y]: Pt, pad = 0) => Math.hypot(x - P[0], y - P[1]) < PR + pad;

    // The planet, drawn as a circle that overshoots a little where the pen closes it.
    const planet = curve((t) => {
        const a = -0.5 + t * (Math.PI * 2 + 0.35);
        return [P[0] + PR * Math.cos(a), P[1] + PR * Math.sin(a)];
    }, 70);
    const crater = (cx: number, cy: number, r: number) =>
        curve((t) => [cx + r * Math.cos(t * Math.PI * 2.1), cy + r * 0.85 * Math.sin(t * Math.PI * 2.1)], 22);

    // The ring: its far half disappears behind the planet, its near half crosses in front.
    const ringAt = ellipse(58, 13, tilt(-16));
    const ringFar = evenly((t) => ringAt(Math.PI + t * Math.PI), 80).filter((p) => !inside(p, 1));
    const ringFarLeft = ringFar.filter(([x]) => x < P[0]);
    const ringFarRight = ringFar.filter(([x]) => x >= P[0]);
    const ringNear = evenly((t) => ringAt(t * Math.PI), 80);

    // The orbit the rocket flies, dashed.
    const orbitRot = tilt(-12);
    const orbitAt = ellipse(126, 50, orbitRot);
    const orbit = evenly((t) => orbitAt(t * Math.PI * 2), 600);

    // The rocket, drawn nose-right around the origin; it is moved along the orbit as a group.
    const rocket = (pts: Pt[]): Pt[] => pts.map(([x, y]) => [x * 1.15, y * 1.15]);
    const body: Pt[] = [...line([17, 0], [5, -6.5], -0.6, 6), ...line([5, -6.5], [-10, -6], 0.3, 8), ...line([-10, -6], [-10, 6], 0, 6), ...line([-10, 6], [5, 6.5], 0.3, 8), ...line([5, 6.5], [17, 0], -0.6, 6)];
    const windowPts = curve((t) => [3 + 2.6 * Math.cos(t * Math.PI * 2.1), 2.6 * Math.sin(t * Math.PI * 2.1)], 16);

    // A crescent moon: an outer arc and an inner one that bites into it.
    const moon: Pt[] = [
        ...curve((t) => {
            const a = Math.PI * 0.55 + t * Math.PI * 1.1;
            return [270 + 15 * Math.cos(a), 38 + 15 * Math.sin(a)];
        }, 26),
        ...curve((t) => {
            const a = Math.PI * 1.55 - t * Math.PI * 0.95;
            return [276 + 12 * Math.cos(a), 36 + 12.5 * Math.sin(a)];
        }, 22),
    ];

    const strokes: Stroke[] = [
        { points: planet, size: 2.6, group: "planet" },
        { points: crater(140, 124, 6), size: 1.7, group: "planet" },
        { points: crater(161, 148, 4), size: 1.6, group: "planet" },
        ...(ringFarLeft.length > 2 ? [{ points: ringFarLeft, size: 2, group: "planet" }] : []),
        ...(ringFarRight.length > 2 ? [{ points: ringFarRight, size: 2, group: "planet" }] : []),
        { points: ringNear, size: 2.2, accent: true, group: "planet" },
        ...dashes(orbit, 8, 7).map((points) => ({ points, size: 1.8, group: "orbit" })),
        { points: moon, size: 2, group: "moon" },
        { points: sparkle(42, 40, 9), size: 1.8, accent: true, group: "spark" },
        { points: sparkle(296, 176, 6), size: 1.6, group: "spark" },
        { points: sparkle(52, 206, 5), size: 1.5, group: "spark" },
        { points: rocket(body), size: 2.4, group: "rocket" },
        { points: rocket(windowPts), size: 1.6, group: "rocket" },
        { points: rocket([...line([-5, -6], [-12, -12], 0.2, 5), ...line([-12, -12], [-10, -6], 0, 4)]), size: 2, group: "rocket" },
        { points: rocket([...line([-5, 6], [-12, 12], -0.2, 5), ...line([-12, 12], [-10, 6], 0, 4)]), size: 2, group: "rocket" },
        { points: rocket([...line([-11, -3], [-20, 0], 0.4, 5), ...line([-20, 0], [-11, 3], 0.4, 5)]), size: 1.8, accent: true, group: "flame" },
    ];
    const drawMs = (strokes.reduce((n, s) => n + s.points.length, 0) / 1300) * 1000;

    let host: HTMLDivElement;
    let start = $state(false);
    let hover = $state(false);
    let boosting = $state(false);
    let pos = $state({ x: orbitAt(0.6)[0], y: orbitAt(0.6)[1], a: 0, hidden: false });

    onMount(() => {
        const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
        let theta = 0.6;
        let raf = 0;
        let last = 0;
        const place = () => {
            const [x, y] = orbitAt(theta);
            const [nx, ny] = orbitAt(theta + 0.01);
            // Behind the planet: the far half of the orbit, where it crosses the disc.
            const far = Math.sin(theta) < 0;
            pos = { x, y, a: (Math.atan2(ny - y, nx - x) * 180) / Math.PI, hidden: far && inside([x, y], 8) };
        };
        place();
        const fly = (now: number) => {
            const dt = last ? Math.min(0.05, (now - last) / 1000) : 0;
            last = now;
            // One lap in 16s at rest; a boost does a lap in about 1.2s.
            theta += dt * (boosting ? 5.2 : (Math.PI * 2) / 16);
            place();
            raf = requestAnimationFrame(fly);
        };
        const stop = whenReady(host, () => {
            start = true;
            if (!reduced) setTimeout(() => (raf = requestAnimationFrame(fly)), drawMs);
        });
        return () => {
            stop();
            cancelAnimationFrame(raf);
        };
    });

    function boost() {
        if (boosting || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
        boosting = true;
        setTimeout(() => (boosting = false), 1250);
    }
</script>

<!-- Decorative: out of the accessibility tree and the tab order; the boost is a
     pointer-only flourish. -->
<!-- svelte-ignore a11y_no_static_element_interactions, a11y_click_events_have_key_events -->
<div
    class="orbit"
    class:drawn={start}
    class:boosting
    class:behind={pos.hidden}
    bind:this={host}
    style:--rx={`${pos.x}px`}
    style:--ry={`${pos.y}px`}
    style:--ra={`${pos.a}deg`}
    onpointerenter={() => (hover = true)}
    onpointerleave={() => (hover = false)}
    onclick={boost}
    aria-hidden="true"
>
    <Doodle {strokes} width={W} height={H} {start} boil={hover || boosting} pace={1300} class="h-full w-auto max-w-full" />
</div>

<style>
    .orbit {
        height: 100%;
        max-height: 14rem;
        cursor: pointer;
        -webkit-tap-highlight-color: transparent;
    }
    .orbit :global(.g-rocket),
    .orbit :global(.g-flame) {
        fill: var(--color-ink-16);
        transform: translate(var(--rx), var(--ry)) rotate(var(--ra));
        transition: opacity 180ms;
    }
    .orbit :global(.g-flame) {
        transform-box: view-box;
    }
    .orbit :global(.g-flame path) {
        fill: var(--accent);
        transform-box: fill-box;
        transform-origin: right center;
        animation: flicker 180ms steps(2) infinite;
    }
    .orbit.boosting :global(.g-flame path) {
        scale: 1.9 1.3;
    }
    .orbit.behind :global(.g-rocket),
    .orbit.behind :global(.g-flame) {
        opacity: 0;
    }
    .orbit :global(.g-orbit) {
        fill: var(--color-ink-10);
    }
    .orbit :global(.g-planet) {
        fill: var(--color-ink-14);
    }
    .orbit :global(.g-spark path) {
        transform-box: fill-box;
        transform-origin: center;
        transition: scale 260ms cubic-bezier(0.34, 1.56, 0.64, 1);
    }
    .orbit:hover :global(.g-spark path) {
        scale: 1.25;
    }
    .orbit.drawn :global(.g-moon) {
        animation: drift 7s ease-in-out infinite;
    }
    @keyframes flicker {
        50% {
            scale: 0.75 1;
        }
    }
    @keyframes drift {
        50% {
            translate: 0 -4px;
        }
    }
    @media (prefers-reduced-motion: reduce) {
        .orbit :global(*) {
            animation: none !important;
            transition: none !important;
        }
    }
</style>
