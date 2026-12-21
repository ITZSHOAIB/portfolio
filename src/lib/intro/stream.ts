// Plays the first screen in as if an agent were streaming it. The page is already fully
// rendered; this only reveals it. Text is split into token-sized spans that keep their
// space, so nothing moves while it streams, and every change is undone at the end.

export type IntroStep =
    | { type: "step"; verb: string; text: string }
    | { type: "at"; x: number; y: number }
    | { type: "done" };

type Item = { kind: "text" | "block"; el: Element; step?: [string, string] };

const emit = (detail: IntroStep) => dispatchEvent(new CustomEvent<IntroStep>("agent-intro", { detail }));
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

// Roughly the size of model tokens: words, with long ones cut into pieces of up to 5 characters.
const tokenize = (text: string) => text.match(/\s*\S{1,5}|\s+$/g) ?? [text];

function splitText(el: Element) {
    const restore: (() => void)[] = [];
    const spans: HTMLSpanElement[] = [];
    const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
    const nodes: Text[] = [];
    while (walker.nextNode()) {
        const node = walker.currentNode as Text;
        if (node.data.trim()) nodes.push(node);
    }
    for (const node of nodes) {
        const text = node.data;
        // One wrapper per text node, so flex parents (labels with a gap) still see one item.
        const run = document.createElement("span");
        const made = tokenize(text).map((token) => {
            const span = document.createElement("span");
            span.className = "tok";
            span.textContent = token;
            return run.appendChild(span);
        });
        node.parentNode!.insertBefore(run, node);
        spans.push(...made);
        // Keep the original text node, so the framework's reference to it stays valid.
        node.data = "";
        restore.push(() => {
            run.remove();
            node.data = text;
        });
    }
    return { spans, restore: () => restore.forEach((r) => r()) };
}

export async function streamIntro(items: Item[]) {
    const visible = items.filter((item) => item.el.getBoundingClientRect().top < innerHeight);
    const prepared = visible.map((item) => {
        if (item.kind === "text") return { ...item, ...splitText(item.el) };
        item.el.setAttribute("data-render", "pending");
        return { ...item, spans: [] as HTMLSpanElement[], restore: () => item.el.removeAttribute("data-render") };
    });
    // Everything is split, so the containers can show: only the tokens are hidden now.
    document.documentElement.classList.remove("agent-streaming");

    let skipped = false;
    const skip = () => (skipped = true);
    const events = ["pointerdown", "keydown", "wheel", "touchstart"] as const;
    events.forEach((e) => addEventListener(e, skip, { once: true, passive: true }));

    for (const item of prepared) {
        if (skipped) break;
        if (item.step) emit({ type: "step", verb: item.step[0], text: item.step[1] });
        if (item.kind === "block") {
            item.el.setAttribute("data-render", "on");
            const r = item.el.getBoundingClientRect();
            emit({ type: "at", x: r.right + scrollX - 6, y: r.top + scrollY + Math.min(r.height, 40) });
            await sleep(90);
            continue;
        }
        // Model-like pacing: a few tokens at a time, at a slightly uneven rate.
        for (let i = 0; i < item.spans.length && !skipped; ) {
            const n = 3 + Math.floor(Math.random() * 3);
            for (const span of item.spans.slice(i, i + n)) span.classList.add("on");
            i += n;
            const last = item.spans[Math.min(i, item.spans.length) - 1].getBoundingClientRect();
            emit({ type: "at", x: last.right + scrollX + 2, y: last.top + scrollY + last.height * 0.55 });
            await sleep(16 + Math.random() * 14);
        }
    }

    // Finished or skipped: show everything and put the DOM back exactly as it was.
    for (const item of prepared) {
        item.spans.forEach((s) => s.classList.add("on"));
        if (item.kind === "block") item.el.setAttribute("data-render", "on");
    }
    await sleep(skipped ? 0 : 260);
    prepared.forEach((item) => item.restore());
    events.forEach((e) => removeEventListener(e, skip));
    emit({ type: "done" });
}
