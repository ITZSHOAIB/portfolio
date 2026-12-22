<script lang="ts">
    import { onMount, tick } from "svelte";
    import Doodle from "./Doodle.svelte";
    import { curve, line, write, type Pt, type Stroke } from "./ink";
    import { whenReady } from "./ready";

    // A handwritten note beside a section's `# Label`, the way you'd scribble beside a
    // printout. On wide screens the label has a gutter of its own and the note sits under
    // it; on narrow ones the label sits above the heading with empty space to its right, so
    // the note goes there, smaller, with a short arrow pointing back at the label. It is
    // left out when even that doesn't fit.
    let { section, text, arrow = false }: { section: string; text: string; arrow?: boolean } = $props();

    let box = $state<{ x: number; y: number; narrow: boolean } | null>(null);
    let start = $state(false);
    let hover = $state(false);
    let host = $state<HTMLDivElement>();

    const narrow = $derived(!!box?.narrow);
    const size = $derived(narrow ? 24 : 30);
    // Narrow: room for the arrow on the left, then the words.
    const textX = $derived(narrow ? 40 : 4);
    const letters = $derived(write(text, { x: textX, y: narrow ? 27 : 30, size, angle: -2 }));
    const W = $derived(Math.ceil(Math.max(...letters.flat().map(([x]) => x))) + 8);
    const H = $derived(narrow ? 40 : arrow ? 96 : 48);
    const strokes = $derived.by((): Stroke[] => {
        const out: Stroke[] = letters.map((points) => ({ points, size: narrow ? 1.7 : 2, flat: true }));
        if (narrow) {
            // A quick flick from the words back to the label.
            const tail: Pt[] = curve((t) => [34 - t * 28, 18 + t * 4 - Math.sin(t * Math.PI) * 5], 20);
            const [tx, ty] = tail[tail.length - 1];
            out.push(
                { points: tail, size: 2, accent: true },
                { points: line([tx + 8, ty - 7], [tx, ty], 0.4, 6), size: 2, accent: true },
                { points: line([tx + 9, ty + 5], [tx, ty], -0.4, 6), size: 2, accent: true },
            );
        } else if (arrow) {
            // A little curl from under the words down toward what the note is about.
            const mid = W / 2;
            const tail: Pt[] = curve((t) => [mid - 14 + t * 54 + Math.sin(t * Math.PI) * -16, 48 + t * 36 - Math.sin(t * Math.PI) * 4], 32);
            const [tx, ty] = tail[tail.length - 1];
            out.push(
                { points: tail, size: 2.3, accent: true },
                { points: line([tx - 11, ty - 8], [tx, ty], 0.5, 8), size: 2.3, accent: true },
                { points: line([tx - 13, ty + 3], [tx, ty], -0.5, 8), size: 2.3, accent: true },
            );
        }
        return out;
    });

    function measure() {
        // On the canvas the section is somewhere else; it is measured again on the way back.
        if (document.documentElement.classList.contains("boarding")) return;
        const label = document.querySelector<HTMLElement>(`#${section} .frame-label`);
        const beside = label?.nextElementSibling;
        if (!label || !beside) return void (box = null);
        const a = label.getBoundingClientRect();
        // Wide: the heading sits beside the label, leaving the margin empty below it.
        if (beside.getBoundingClientRect().left >= a.right) {
            box = { x: a.left + scrollX - 4, y: a.bottom + scrollY + 20, narrow: false };
            return;
        }
        // Narrow: to the right of the label's text, if the note fits before the edge.
        const range = document.createRange();
        range.selectNodeContents(label);
        const t = range.getBoundingClientRect();
        const room = document.documentElement.clientWidth - 12 - (t.right + 6);
        const need = Math.ceil(Math.max(...write(text, { x: 40, y: 27, size: 24, angle: -2 }).flat().map(([x]) => x))) + 8;
        if (need > room) return void (box = null);
        box = { x: t.right + 6 + scrollX, y: t.top + t.height / 2 - 22 + scrollY, narrow: true };
    }

    onMount(() => {
        const el = document.getElementById(section);
        const enter = () => (hover = true);
        const leave = () => (hover = false);
        el?.addEventListener("pointerenter", enter);
        el?.addEventListener("pointerleave", leave);
        let stopReady: (() => void) | undefined;
        const ready = () => {
            measure();
            tick().then(() => {
                if (host) stopReady = whenReady(host, () => (start = true));
            });
        };
        const onResize = () => {
            const had = !!box;
            measure();
            if (!had && box) ready();
        };
        document.fonts.ready.then(ready);
        addEventListener("resize", onResize);
        // Images and fonts above can still move the section after the first measure.
        const grown = new ResizeObserver(() => box && measure());
        grown.observe(document.body);
        return () => {
            grown.disconnect();
            stopReady?.();
            el?.removeEventListener("pointerenter", enter);
            el?.removeEventListener("pointerleave", leave);
            removeEventListener("resize", onResize);
        };
    });
</script>

{#if box}
    <div class="margin-note" bind:this={host} style:translate={`${box.x}px ${box.y}px`} style:width={`${W}px`} style:height={`${H}px`} aria-hidden="true">
        <Doodle {strokes} width={W} height={H} {start} boil={hover} pace={narrow ? 500 : 700} class="block h-full w-full" />
    </div>
{/if}

<style>
    .margin-note {
        position: absolute;
        top: 0;
        left: 0;
        z-index: 5;
        pointer-events: none;
        --doodle-ink: var(--color-ink-14);
    }
</style>
