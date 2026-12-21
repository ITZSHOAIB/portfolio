<script lang="ts">
    import { onMount } from "svelte";
    import Doodle from "./Doodle.svelte";
    import { curve, dashes, evenly, line, sparkle, write, type Pt, type Stroke } from "./ink";
    import { whenReady } from "./ready";
    import { arc } from "./shapes";

    // The end of the page: a handwritten thank-you, and a letter flying into a mailbox whose
    // flag pops up once it's in, pointing at the real "say hi" line below.
    let { email }: { email?: string } = $props();

    const W = 460;
    const H = 190;
    const ground = 176;

    const words = write("thanks for reading!", { x: 10, y: 62, size: 40, angle: -3 });

    // The mailbox, front on: an arched door on a post.
    const bx = 384; // centre
    const half = 30;
    const shoulder = 112;
    const bottom = 146;
    const box: Pt[] = [
        ...line([bx - half, bottom], [bx - half, shoulder], 0.3, 10),
        ...arc(bx, shoulder, half, Math.PI, Math.PI * 2),
        ...line([bx + half, shoulder], [bx + half, bottom], -0.3, 10),
        ...line([bx + half, bottom], [bx - half, bottom], 0.4, 12),
    ];
    const door: Pt[] = [
        ...line([bx - half + 7, bottom - 6], [bx - half + 7, shoulder + 2], 0.2, 8),
        ...arc(bx, shoulder + 2, half - 7, Math.PI, Math.PI * 2),
        ...line([bx + half - 7, shoulder + 2], [bx + half - 7, bottom - 6], -0.2, 8),
    ];

    // The letter, mid-flight along a dashed trail into the box.
    const trail = evenly((t) => [140 + t * 146, 156 - Math.sin(t * Math.PI) * 30 - t * 40], 300);
    const ex = 312;
    const ey = 112;
    const tilt = 0.14;
    const env = (pts: Pt[]): Pt[] =>
        pts.map(([x, y]) => [ex + x * Math.cos(tilt) - y * Math.sin(tilt), ey + x * Math.sin(tilt) + y * Math.cos(tilt)]);

    const corners = (pts: Pt[]): Pt[] => pts.slice(1).flatMap((q, i) => line(pts[i], q, 0.3, 10));
    const fx = bx + half + 16; // flag pole
    const strokes: Stroke[] = [
        ...words.map((points): Stroke => ({ points, size: 2.2, flat: true })),
        { points: line([200, ground], [W - 8, ground], 0.8, 40), size: 2.4 },
        ...[236, 246, 440, 450].map((x, i): Stroke => ({ points: curve((t) => [x + t * (i % 2 ? -3 : 3), ground - t * 8], 5), size: 1.6 })),
        { points: line([bx - 4, ground], [bx - 4, bottom], 0.2, 8), size: 2.4 },
        { points: line([bx + 4, ground], [bx + 4, bottom], -0.2, 8), size: 2.4 },
        { points: box, size: 2.8 },
        { points: door, size: 1.8 },
        { points: line([bx - 6, 132], [bx + 6, 132], 0.3, 6), size: 2.2 },
        ...dashes(trail, 8, 7).map((points): Stroke => ({ points, size: 1.8 })),
        // Each edge drawn as its own short line, so the corners stay corners.
        { points: env(corners([[-21, -13], [21, -13], [21, 13], [-21, 13], [-21, -13]])), size: 2.4, group: "letter" },
        { points: env(corners([[-21, -13], [0, 3], [21, -13]])), size: 2, group: "letter" },
        { points: line([bx + half, 134], [fx, 134], 0.2, 6), size: 2 },
        // The flag pivots at the bottom of its pole, so it can lie flat and pop up.
        { points: line([fx, 134], [fx, 90], 0.3, 10), size: 2.2, group: "flag" },
        { points: [...line([fx, 90], [fx + 18, 96], 0.6, 8), ...line([fx + 18, 96], [fx, 104], 0.6, 8)], size: 2.2, accent: true, group: "flag" },
        { points: sparkle(fx + 24, 76, 7), size: 1.8, accent: true },
    ];

    let start = $state(false);
    let hover = $state(false);
    let host = $state<HTMLDivElement>();

    onMount(() => (host ? whenReady(host, () => (start = true)) : undefined));
</script>

<footer class="landing mt-14 pb-24 lg:pb-6">
    <div
        class="art"
        class:go={start}
        class:hover
        bind:this={host}
        onpointerenter={() => (hover = true)}
        onpointerleave={() => (hover = false)}
        aria-hidden="true"
    >
        <Doodle {strokes} width={W} height={H} {start} boil={hover} pace={1100} class="block h-auto w-full" />
    </div>
    <p class="mt-4 text-sm text-ink-14">
        Thanks for reading.
        {#if email}
            Say hi at
            <a class="font-medium text-ink-17 underline decoration-ink-11 underline-offset-4 hover:decoration-[var(--accent)]" href={`mailto:${email}`}>{email}</a>.
        {/if}
    </p>
</footer>

<style>
    .art {
        width: min(100%, 28.75rem);
        --doodle-ink: var(--color-ink-15);
    }
    /* The letter bobs a little in flight; the flag flips up once everything is drawn and
       waves when you hover. */
    .art :global(.g-letter) {
        animation: bob 3.2s ease-in-out infinite;
    }
    .art :global(.g-flag) {
        transform-box: fill-box;
        transform-origin: 0% 100%;
        transform: rotate(80deg);
        transition: transform 500ms cubic-bezier(0.34, 1.6, 0.5, 1) 2.8s;
    }
    .art.go :global(.g-flag) {
        transform: none;
    }
    .art.go.hover :global(.g-flag) {
        transition-delay: 0s;
        animation: wave 0.9s ease-in-out;
    }
    @keyframes bob {
        50% {
            translate: 0 -4px;
        }
    }
    @keyframes wave {
        30% {
            transform: rotate(-10deg);
        }
        65% {
            transform: rotate(6deg);
        }
    }
    @media (prefers-reduced-motion: reduce) {
        .art :global(.g-letter) {
            animation: none;
        }
        .art :global(.g-flag) {
            transform: none;
            transition: none;
        }
    }
</style>
