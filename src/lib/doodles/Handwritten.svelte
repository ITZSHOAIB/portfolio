<script lang="ts">
    import { inkPath, jitter, write } from "./ink";

    // Words in the site's handwriting, set in a line of type: they take the text's size, sit on
    // its baseline and stay together on a line. Part of the page as it arrives; they wobble
    // like the other doodles while `boil` is on.
    let { text, scale = 1.28, tilt = 0, boil = false }: { text: string; scale?: number; tilt?: number; boil?: boolean } = $props();

    // Drawn 100 units to the em, with room for tall letters and tails.
    const UP = 100;
    const DOWN = 40;
    const PEN = 5.8;
    const words = $derived(
        text.split(" ").map((word) => {
            const strokes = write(word, { x: 0, y: 0, size: 100 });
            return { word, strokes, width: Math.ceil(Math.max(...strokes.flat().map(([x]) => x))) + 4, paths: strokes.map((s) => inkPath(s, PEN, true, true)) };
        }),
    );

    let frame = $state(0);
    $effect(() => {
        if (!boil || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
        const id = setInterval(() => (frame = (frame % 3) + 1), 125);
        return () => {
            clearInterval(id);
            frame = 0;
        };
    });
</script>

<span class="phrase" style:--scale={scale} style:rotate={tilt ? `${tilt}deg` : undefined}
    >{#each words as { word, strokes, width, paths }, i}{#if i}{" "}{/if}<span class="word"
            ><span class="sr-only">{word}</span><svg viewBox={`0 ${-UP} ${width} ${UP + DOWN}`} style:width={`calc(${width / 100}em * var(--scale))`} aria-hidden="true" focusable="false"
                >{#each strokes as s, n}<path d={frame ? inkPath(jitter(s, 1.6, 97 * frame + n), PEN, true, true) : paths[n]} />{/each}</svg
            ></span
        >{/each}</span
>

<style>
    .phrase {
        display: inline-block;
        white-space: nowrap;
    }
    /* A pen's first letter leans back over the word before it. */
    .phrase:not(:first-child) {
        margin-left: 0.12em;
    }
    .word {
        position: relative;
    }
    svg {
        display: inline-block;
        height: calc(1.4em * var(--scale));
        /* Only its width counts: the line keeps its height, and the letters their baseline. */
        margin-block: calc(-0.6em * var(--scale)) calc(-0.4em * var(--scale));
        overflow: visible;
        vertical-align: baseline;
        fill: var(--accent-ink);
    }
</style>
