// Plays the first screen in as if an agent were writing it. The page is already fully
// rendered; this only reveals it. Prose streams word by word; structured parts (photo,
// labels, rows, buttons, cards) render in whole, the way UI arrives from a model. Every
// reveal is a CSS animation with a precomputed delay, so the browser keeps it smooth, and
// every change to the DOM is undone at the end.

export type IntroStep =
    | { type: "step"; verb: string; text: string }
    | { type: "at"; x: number; y: number }
    | { type: "done" };

export type Item = {
    kind: "text" | "block";
    el: Element;
    step?: [string, string];
    /** ms between words (text) or after the block starts (block). */
    gap?: number;
};

type Beat = { at: number; el: Element; kind: "word" | "block" };

const emit = (detail: IntroStep) => dispatchEvent(new CustomEvent<IntroStep>("agent-intro", { detail }));

const WORD_MS = 560;
const BLOCK_MS = 640;

function splitWords(el: Element) {
    const restore: (() => void)[] = [];
    const words: HTMLSpanElement[] = [];
    const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
    const nodes: Text[] = [];
    while (walker.nextNode()) {
        const node = walker.currentNode as Text;
        if (node.data.trim()) nodes.push(node);
    }
    for (const node of nodes) {
        const text = node.data;
        // One wrapper per text node, so flex parents still see a single item.
        const run = document.createElement("span");
        for (const word of text.match(/\s*\S+|\s+$/g) ?? [text]) {
            const span = document.createElement("span");
            span.className = "tok";
            span.textContent = word;
            words.push(run.appendChild(span));
        }
        node.parentNode!.insertBefore(run, node);
        // Keep the original text node, so the framework's reference to it stays valid.
        node.data = "";
        restore.push(() => {
            run.remove();
            node.data = text;
        });
    }
    return { words, restore: () => restore.forEach((r) => r()) };
}

export function streamIntro(items: Item[]) {
    const visible = items.filter((item) => item.el.getBoundingClientRect().top < innerHeight);
    const beats: Beat[] = [];
    const steps: { at: number; step: [string, string] }[] = [];
    const restores: (() => void)[] = [];
    let t = 0;

    for (const item of visible) {
        if (item.step) steps.push({ at: t, step: item.step });
        if (item.kind === "block") {
            const el = item.el as HTMLElement;
            el.dataset.render = "";
            el.style.setProperty("--d", `${t}ms`);
            restores.push(() => {
                delete el.dataset.render;
                el.style.removeProperty("--d");
            });
            beats.push({ at: t, el, kind: "block" });
            t += item.gap ?? 90;
            continue;
        }
        const { words, restore } = splitWords(item.el);
        restores.push(restore);
        for (const word of words) {
            word.style.setProperty("--d", `${t}ms`);
            beats.push({ at: t, el: word, kind: "word" });
            t += item.gap ?? 45;
        }
        t += 80; // a breath between paragraphs
    }
    const end = (beats.at(-1)?.at ?? 0) + Math.max(WORD_MS, BLOCK_MS);

    // Everything is prepared, so the containers can show; the animations take it from here.
    document.documentElement.classList.remove("agent-streaming");

    let finished = false;
    let raf = 0;
    let beat = -1;
    let stepIndex = -1;
    const t0 = performance.now();

    const finish = () => {
        if (finished) return;
        finished = true;
        cancelAnimationFrame(raf);
        restores.forEach((r) => r());
        events.forEach((e) => removeEventListener(e, finish));
        emit({ type: "done" });
    };

    // The cursor follows the newest word or block as it appears.
    const frame = (now: number) => {
        const elapsed = now - t0;
        while (stepIndex + 1 < steps.length && steps[stepIndex + 1].at <= elapsed) {
            const [verb, text] = steps[++stepIndex].step;
            emit({ type: "step", verb, text });
        }
        let next = beat;
        while (next + 1 < beats.length && beats[next + 1].at <= elapsed) next++;
        if (next !== beat && next >= 0) {
            beat = next;
            const { el, kind } = beats[beat];
            const r = el.getBoundingClientRect();
            if (kind === "word") emit({ type: "at", x: r.right + scrollX + 3, y: r.bottom + scrollY - r.height * 0.25 });
            else emit({ type: "at", x: r.right + scrollX - 10, y: r.top + scrollY + Math.min(r.height * 0.5, 36) });
        }
        if (elapsed >= end) finish();
        else raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);

    // Any input shows everything at once.
    const events = ["pointerdown", "keydown", "wheel", "touchstart"] as const;
    events.forEach((e) => addEventListener(e, finish, { once: true, passive: true }));
}
