<script lang="ts">
    import { onMount, tick } from "svelte";
    import Doodle from "./Doodle.svelte";
    import { curve, type Stroke } from "./ink";
    import { whenReady } from "./ready";

    // A hand-drawn squiggle under one word of a heading, laid over the page so the
    // heading's markup stays untouched. It is drawn at the word's real width, so the ink
    // never stretches, and it boils while the heading is hovered.
    let { target, word }: { target: string; word: string } = $props();

    let box = $state<{ x: number; y: number; w: number } | null>(null);
    let start = $state(false);
    let hover = $state(false);
    let host = $state<HTMLDivElement>();

    const H = 14;
    const strokes = $derived.by((): Stroke[] => {
        if (!box) return [];
        const w = box.w + 6;
        return [
            {
                points: curve((t) => [3 + t * (w - 6), H / 2 + Math.sin(t * Math.PI * 2 * Math.max(2, w / 70)) * 3.2 * (1 - t * 0.35)], 60),
                size: 2.6,
                accent: true,
            },
        ];
    });

    function measure() {
        const el = document.querySelector(target);
        if (!el) return;
        const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
        while (walker.nextNode()) {
            const node = walker.currentNode as Text;
            const at = node.data.lastIndexOf(word);
            if (at < 0) continue;
            const range = document.createRange();
            range.setStart(node, at);
            range.setEnd(node, at + word.length);
            const rects = range.getClientRects();
            const r = rects[rects.length - 1];
            if (r) box = { x: r.left + scrollX, y: r.bottom + scrollY - 3, w: r.width };
            return;
        }
    }

    onMount(() => {
        const el = document.querySelector(target);
        const enter = () => (hover = true);
        const leave = () => (hover = false);
        el?.addEventListener("pointerenter", enter);
        el?.addEventListener("pointerleave", leave);
        let stopReady: (() => void) | undefined;
        // Measure once the page is in its final layout, then draw in when seen.
        const ready = () => {
            measure();
            tick().then(() => {
                if (host) stopReady = whenReady(host, () => (start = true));
            });
        };
        const onIntro = (e: Event) => (e as CustomEvent<{ type: string }>).detail?.type === "done" && setTimeout(ready, 200);
        if (document.documentElement.classList.contains("agent-streaming")) addEventListener("agent-intro", onIntro);
        else document.fonts.ready.then(ready);
        addEventListener("resize", measure);
        return () => {
            stopReady?.();
            el?.removeEventListener("pointerenter", enter);
            el?.removeEventListener("pointerleave", leave);
            removeEventListener("agent-intro", onIntro);
            removeEventListener("resize", measure);
        };
    });
</script>

{#if box}
    <div
        class="underline-doodle"
        bind:this={host}
        style:translate={`${box.x - 3}px ${box.y}px`}
        style:width={`${box.w + 6}px`}
        aria-hidden="true"
    >
        <Doodle {strokes} width={box.w + 6} height={H} {start} boil={hover} pace={180} class="block h-full w-full" />
    </div>
{/if}

<style>
    .underline-doodle {
        position: absolute;
        top: 0;
        left: 0;
        z-index: 5;
        height: 14px;
        pointer-events: none;
    }
</style>
