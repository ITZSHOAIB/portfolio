<script lang="ts">
    import { onMount, tick } from "svelte";
    import Doodle from "./Doodle.svelte";
    import { curve, rng, type Stroke } from "./ink";
    import { whenReady } from "./ready";

    // A highlighter swipe across the part of a heading that carries its claim, the way you'd
    // mark a printout. One broad stroke per line the phrase sits on, laid over the page so
    // the heading's markup stays untouched. The stroke is one solid tint, blended so only the
    // page under it takes the colour and the letters keep theirs: the words read as if the
    // swipe were behind them.
    // It draws in when seen and wobbles while the heading is hovered.
    let { target, phrase }: { target: string; phrase: string } = $props();

    type Line = { x: number; y: number; w: number; h: number };
    let lines = $state<Line[]>([]);
    let start = $state(false);
    let hover = $state(false);
    let host = $state<HTMLDivElement>();

    // The page box all the lines share, and each line's stroke inside it.
    const frame = $derived.by(() => {
        if (!lines.length) return null;
        const x = Math.min(...lines.map((l) => l.x)) - 6;
        const y = Math.min(...lines.map((l) => l.y)) - 4;
        const w = Math.max(...lines.map((l) => l.x + l.w)) + 6 - x;
        const h = Math.max(...lines.map((l) => l.y + l.h)) + 4 - y;
        return { x, y, w, h };
    });
    const strokes = $derived.by((): Stroke[] => {
        if (!frame) return [];
        return lines.map((l, i) => {
            const r = rng(i * 31 + phrase.length);
            const size = l.h * 0.56;
            // Sits a little low on the line, like a hand-held marker, and rises slightly.
            const y0 = l.y - frame.y + l.h * 0.6;
            const tilt = (r() - 0.5) * 3;
            const x0 = l.x - frame.x - 2;
            return {
                points: curve((t) => [x0 + t * (l.w + 6), y0 - t * tilt + Math.sin(t * Math.PI) * 1.2], Math.max(12, Math.round(l.w / 10))),
                size,
                flat: true,
            };
        });
    });

    function measure() {
        // On the canvas the heading is somewhere else; it is measured again on the way back.
        if (document.documentElement.classList.contains("boarding")) return;
        const el = document.querySelector(target);
        if (!el) return void (lines = []);
        const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
        while (walker.nextNode()) {
            const node = walker.currentNode as Text;
            const at = node.data.indexOf(phrase);
            if (at < 0) continue;
            const range = document.createRange();
            range.setStart(node, at);
            range.setEnd(node, at + phrase.length);
            // One rect per line (a wrapped phrase has more than one); merge any pieces of
            // the same line.
            const byLine = new Map<number, Line>();
            for (const r of range.getClientRects()) {
                if (r.width < 1) continue;
                const key = Math.round(r.top);
                const prev = byLine.get(key);
                const box = { x: r.left + scrollX, y: r.top + scrollY, w: r.width, h: r.height };
                if (!prev) byLine.set(key, box);
                else {
                    const x = Math.min(prev.x, box.x);
                    byLine.set(key, { x, y: prev.y, w: Math.max(prev.x + prev.w, box.x + box.w) - x, h: prev.h });
                }
            }
            lines = [...byLine.values()];
            return;
        }
        lines = [];
    }

    onMount(() => {
        const el = document.querySelector(target);
        const enter = () => (hover = true);
        const leave = () => (hover = false);
        el?.addEventListener("pointerenter", enter);
        el?.addEventListener("pointerleave", leave);
        let stopReady: (() => void) | undefined;
        const ready = () => {
            measure();
            tick().then(() => {
                stopReady?.();
                if (host) stopReady = whenReady(host, () => (start = true));
            });
        };
        document.fonts.ready.then(ready);
        // Fonts, images above and the window width all move the heading.
        const again = () => {
            const had = lines.length > 0;
            measure();
            if (!had && lines.length) ready();
        };
        const grown = new ResizeObserver(again);
        grown.observe(document.body);
        addEventListener("resize", again);
        return () => {
            grown.disconnect();
            removeEventListener("resize", again);
            stopReady?.();
            el?.removeEventListener("pointerenter", enter);
            el?.removeEventListener("pointerleave", leave);
        };
    });
</script>

{#if frame}
    <div
        class="highlight"
        bind:this={host}
        style:translate={`${frame.x}px ${frame.y}px`}
        style:width={`${frame.w}px`}
        style:height={`${frame.h}px`}
        aria-hidden="true"
    >
        <Doodle {strokes} width={frame.w} height={frame.h} {start} boil={hover} pace={260} class="block h-full w-full" />
    </div>
{/if}

<style>
    /* Light page: a pale tint, multiplied, so white turns tint and dark letters stay dark.
       Dark page: a deep tint, lightened, so the near-black page turns tint and the light
       letters stay as bright as the rest of the heading. Both tints keep the heading's text
       contrast above 7:1. */
    .highlight {
        --doodle-ink: light-dark(color-mix(in oklab, var(--accent) 42%, #fff), color-mix(in oklab, var(--accent) 38%, #0c0b0a));
        position: absolute;
        top: 0;
        left: 0;
        z-index: 5;
        pointer-events: none;
        mix-blend-mode: multiply;
    }
    :global(:root[data-theme="dark"]) .highlight {
        mix-blend-mode: lighten;
    }
    @media (prefers-color-scheme: dark) {
        :global(:root:not([data-theme="light"])) .highlight {
            mix-blend-mode: lighten;
        }
    }
</style>
