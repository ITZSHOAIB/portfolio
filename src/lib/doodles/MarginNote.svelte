<script lang="ts">
    import { onMount, tick } from "svelte";
    import Doodle from "./Doodle.svelte";
    import { curve, line, write, type Pt, type Stroke } from "./ink";
    import { whenReady } from "./ready";

    // A handwritten note in a section's margin, under its `# Label`, the way you'd scribble
    // beside a printout. It only appears where the label has a gutter of its own (wide
    // screens); on narrow ones the label sits above the heading and there is no margin.
    let { section, text, arrow = false }: { section: string; text: string; arrow?: boolean } = $props();

    const SIZE = 30;
    let box = $state<{ x: number; y: number } | null>(null);
    let start = $state(false);
    let hover = $state(false);
    let host = $state<HTMLDivElement>();

    const letters = $derived(write(text, { x: 4, y: 30, size: SIZE, angle: -2 }));
    const W = $derived(Math.ceil(Math.max(...letters.flat().map(([x]) => x))) + 8);
    const H = $derived(arrow ? 96 : 48);
    const strokes = $derived.by((): Stroke[] => {
        const out: Stroke[] = letters.map((points) => ({ points, size: 2.3 }));
        if (arrow) {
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
        const label = document.querySelector<HTMLElement>(`#${section} > div:first-child > p:first-child`);
        const beside = label?.nextElementSibling;
        if (!label || !beside) return void (box = null);
        const a = label.getBoundingClientRect();
        // Only when the heading sits beside the label, leaving the margin empty below it.
        if (beside.getBoundingClientRect().left < a.right) return void (box = null);
        box = { x: a.left + scrollX - 4, y: a.bottom + scrollY + 20 };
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
        const onIntro = (e: Event) => (e as CustomEvent<{ type: string }>).detail?.type === "done" && setTimeout(ready, 200);
        const onResize = () => {
            const had = !!box;
            measure();
            if (!had && box) ready();
        };
        if (document.documentElement.classList.contains("agent-streaming")) addEventListener("agent-intro", onIntro);
        else document.fonts.ready.then(ready);
        addEventListener("resize", onResize);
        // Images and fonts above can still move the section after the first measure.
        const grown = new ResizeObserver(() => box && measure());
        grown.observe(document.body);
        return () => {
            grown.disconnect();
            stopReady?.();
            el?.removeEventListener("pointerenter", enter);
            el?.removeEventListener("pointerleave", leave);
            removeEventListener("agent-intro", onIntro);
            removeEventListener("resize", onResize);
        };
    });
</script>

{#if box}
    <div class="margin-note" bind:this={host} style:translate={`${box.x}px ${box.y}px`} style:width={`${W}px`} style:height={`${H}px`} aria-hidden="true">
        <Doodle {strokes} width={W} height={H} {start} boil={hover} pace={700} class="block h-full w-full" />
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
