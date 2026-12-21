<script lang="ts">
    import { onMount } from "svelte";
    import Doodle from "./Doodle.svelte";
    import { curve, sparkle, write, type Stroke } from "./ink";
    import { whenReady } from "./ready";
    import { balloon } from "./shapes";

    // The end of the page: the panel's balloon comes down on a hill, with a handwritten
    // thank-you. The words are also real text below it, with a way to say hi.
    let { email }: { email?: string } = $props();

    const W = 440;
    const H = 180;
    const hillY = (x: number) => 166 - 20 * Math.exp(-(((x - 316) / 96) ** 2));
    // Felix sets "!" a word-space away; tuck it in after the last letter instead.
    const hand = { y: 78, size: 27, angle: -4, tracking: 24 };
    const words = write("thanks for reading", { x: 14, ...hand });
    const endX = Math.max(...words.flat().map(([x]) => x));
    const bang0 = Math.min(...write("!", { x: 0, ...hand }).flat().map(([x]) => x));
    const bangX = endX + 5 - bang0;
    // Follow the tilted baseline out to where the "!" goes.
    const bang = write("!", { ...hand, x: bangX, y: hand.y + (bangX - 14) * Math.tan((hand.angle * Math.PI) / 180) });
    const strokes: Stroke[] = [
        { points: curve((t) => [8 + t * (W - 16), hillY(8 + t * (W - 16))], 70), size: 2.4 },
        // A few grass ticks either side of where it lands.
        ...[238, 250, 384, 396].map((x, i): Stroke => ({
            points: curve((t) => [x + t * (i % 2 ? -3 : 3), hillY(x) - t * 7], 5),
            size: 1.5,
        })),
        ...balloon(316, 84, 0.7),
        ...[...words, ...bang].map((points): Stroke => ({ points, size: 2 })),
        { points: sparkle(212, 34, 8), size: 1.8, accent: true },
    ];

    let start = $state(false);
    let hover = $state(false);
    let host = $state<HTMLDivElement>();

    onMount(() => (host ? whenReady(host, () => (start = true)) : undefined));
</script>

<footer class="landing mt-14 pb-24 lg:pb-6">
    <div
        class="art"
        class:down={start}
        bind:this={host}
        onpointerenter={() => (hover = true)}
        onpointerleave={() => (hover = false)}
        aria-hidden="true"
    >
        <Doodle {strokes} width={W} height={H} {start} boil={hover} pace={700} class="block h-auto w-full" />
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
        width: min(100%, 27.5rem);
    }
    /* It drifts down onto the hill while it is being drawn. */
    .art :global(.g-balloon) {
        transform: translateY(-46px);
        transition: transform 2.6s cubic-bezier(0.22, 0.8, 0.3, 1);
    }
    .art.down :global(.g-balloon) {
        transform: none;
    }
    @media (prefers-reduced-motion: reduce) {
        .art :global(.g-balloon) {
            transform: none;
            transition: none;
        }
    }
</style>
