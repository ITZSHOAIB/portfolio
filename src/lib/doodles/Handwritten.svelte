<script lang="ts">
    import { inkPath, write } from "./ink";

    // Words in the site's handwriting, set in a line of type: they take the text's size, sit on
    // its baseline and stay together on a line. Still, and part of the page as it arrives.
    let { text }: { text: string } = $props();

    // Drawn 100 units to the em, with room for tall letters and tails.
    const UP = 100;
    const DOWN = 40;
    const words = $derived(
        text.split(" ").map((word) => {
            const strokes = write(word, { x: 0, y: 0, size: 100 });
            return { word, width: Math.ceil(Math.max(...strokes.flat().map(([x]) => x))) + 4, paths: strokes.map((s) => inkPath(s, 5.6, true, true)) };
        }),
    );
</script>

<span class="phrase">{#each words as { word, width, paths }, i}{#if i}{" "}{/if}<span class="word"
        ><span class="sr-only">{word}</span><svg viewBox={`0 ${-UP} ${width} ${UP + DOWN}`} style:width={`calc(${width / 100}em * var(--scale))`} aria-hidden="true" focusable="false"
            >{#each paths as d}<path {d} />{/each}</svg
        ></span
    >{/each}</span>

<style>
    .phrase {
        white-space: nowrap;
    }
    /* A pen's first letter leans back over the word before it. */
    .phrase:not(:first-child) {
        margin-left: 0.12em;
    }
    .word {
        --scale: 1.28;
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
