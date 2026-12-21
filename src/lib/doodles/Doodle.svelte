<script lang="ts">
    import { onMount } from "svelte";
    import { inkPath, jitter, type Stroke } from "./ink";

    // A hand-drawn doodle. It draws itself stroke by stroke when `start` turns true, in the
    // order the strokes are listed, and "boils" (redraws with a slight wobble a few times a
    // second, like hand-drawn animation) while `boil` is on. Purely decorative.
    let {
        strokes,
        width,
        height,
        start = true,
        boil = false,
        pace = 900,
        class: className = "",
    }: {
        strokes: Stroke[];
        width: number;
        height: number;
        start?: boolean;
        boil?: boolean;
        /** Points drawn per second. */
        pace?: number;
        class?: string;
    } = $props();

    const total = $derived(strokes.reduce((n, s) => n + s.points.length, 0));
    let drawn = $state(0);
    let frame = $state(0);
    let reduced = false;

    // Three boil frames, made once; the wobble cycles through them.
    const frames = $derived([0, 1, 2].map((f) => strokes.map((s, i) => (f === 0 ? s.points : jitter(s.points, 0.9, 97 * f + i)))));

    const paths = $derived.by(() => {
        let left = drawn;
        return strokes.map((s, i) => {
            const pts = boil && left >= total ? frames[frame][i] : s.points;
            const take = Math.min(pts.length, Math.max(0, Math.floor(left)));
            left -= s.points.length;
            if (take < 2) return "";
            return inkPath(take === pts.length ? pts : pts.slice(0, take), s.size, take === pts.length, s.flat);
        });
    });

    const groups = $derived.by(() => {
        const out = new Map<string, number[]>();
        strokes.forEach((s, i) => out.set(s.group ?? "", [...(out.get(s.group ?? "") ?? []), i]));
        return [...out];
    });

    onMount(() => {
        reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
    });

    // Draw in when started.
    $effect(() => {
        if (!start || drawn >= total) return;
        if (reduced) {
            drawn = total;
            return;
        }
        let raf = 0;
        let last = performance.now();
        const step = (now: number) => {
            drawn = Math.min(total, drawn + ((now - last) / 1000) * pace);
            last = now;
            if (drawn < total) raf = requestAnimationFrame(step);
        };
        raf = requestAnimationFrame(step);
        return () => cancelAnimationFrame(raf);
    });

    // Boil while asked to, at hand-drawn animation's usual 8 frames a second.
    $effect(() => {
        if (!boil || reduced) {
            frame = 0;
            return;
        }
        const id = setInterval(() => (frame = (frame + 1) % 3), 125);
        return () => clearInterval(id);
    });
</script>

<svg class={["doodle", className]} viewBox={`0 0 ${width} ${height}`} aria-hidden="true" focusable="false">
    {#each groups as [name, indexes] (name)}
        <g class={name ? `g-${name}` : undefined}>
            {#each indexes as i (i)}
                {#if paths[i]}
                    <path d={paths[i]} class:accent={strokes[i].accent} />
                {/if}
            {/each}
        </g>
    {/each}
</svg>

<style>
    .doodle {
        overflow: visible;
        fill: var(--doodle-ink, var(--color-ink-12));
    }
    .doodle :global(path.accent) {
        fill: var(--accent);
    }
</style>
