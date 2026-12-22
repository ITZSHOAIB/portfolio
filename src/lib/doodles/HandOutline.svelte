<script lang="ts">
    import { onMount, type Snippet } from "svelte";
    import Doodle from "./Doodle.svelte";
    import { curve, rng, type Pt, type Stroke } from "./ink";
    import { whenReady } from "./ready";

    // A block of content with a pen outline drawn round it: a rounded box, a little wobbly,
    // in one stroke that runs past where it started. It is measured to the block, so the
    // ink never stretches, and draws itself in when the block comes on screen.
    let {
        seed = 1,
        accent = false,
        class: className = "",
        children,
    }: { seed?: number; accent?: boolean; class?: string; children: Snippet } = $props();

    const PAD = 6;
    let host = $state<HTMLDivElement>();
    let w = $state(0);
    let h = $state(0);
    let start = $state(false);

    const strokes = $derived.by((): Stroke[] => {
        if (!w || !h) return [];
        const r = rng(seed * 7919);
        const a = w / 2;
        const b = h / 2;
        const n = 7; // superellipse power: a rounded box
        const phase = [r() * 6, r() * 6, r() * 6];
        const from = -2.3 + r() * 0.3;
        const steps = Math.max(80, Math.round((w + h) / 5));
        const points: Pt[] = curve((t) => {
            const ang = from + t * (Math.PI * 2 + 0.3);
            const c = Math.cos(ang);
            const s = Math.sin(ang);
            // Slow wobble, and the pen drifting out a few pixels as it closes the loop.
            const wob = Math.sin(ang * 2 + phase[0]) * 1.6 + Math.sin(ang * 3 + phase[1]) * 1.1;
            const drift = t * 4;
            const x = (a + wob + drift) * Math.sign(c) * Math.abs(c) ** (2 / n);
            const y = (b + wob * 0.8 + drift) * Math.sign(s) * Math.abs(s) ** (2 / n);
            return [PAD + a + x, PAD + b + y];
        }, steps);
        return [{ points, size: 2, accent }];
    });

    onMount(() => {
        if (!host) return;
        const fit = new ResizeObserver(() => {
            if (!host) return;
            w = host.offsetWidth;
            h = host.offsetHeight;
        });
        fit.observe(host);
        const stop = whenReady(host, () => (start = true));
        return () => {
            fit.disconnect();
            stop();
        };
    });
</script>

<div class={["hand-outline", className]} bind:this={host}>
    {#if w && h}
        <div class="ink" aria-hidden="true" style:inset={`-${PAD}px`}>
            <Doodle {strokes} width={w + PAD * 2} height={h + PAD * 2} {start} pace={Math.max(80, (w + h) / 5) / 0.9} class="block h-full w-full" />
        </div>
    {/if}
    {@render children()}
</div>

<style>
    .hand-outline {
        position: relative;
    }
    .ink {
        position: absolute;
        pointer-events: none;
        --doodle-ink: var(--color-ink-11);
    }
</style>
