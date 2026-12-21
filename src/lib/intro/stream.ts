// Generates the first screen in front of the reader, the way agent-built UI streams:
// the model emits a structure, and the client renders whatever has arrived. So each
// element enters the layout empty (a frame first), its text grows at the end in uneven
// token bursts, containers lengthen as content lands, and a dot marks where it is
// writing. The page is already rendered; this hides it and plays it back in document
// order, then leaves the DOM exactly as it was.

export type IntroStep = { type: "done" };

type Op =
    | { kind: "open"; el: Element; weight: number; atomic: boolean }
    | { kind: "text"; node: Text; full: string; tokens: string[] }
    | { kind: "pause"; ms: number };

const ATOMIC = new Set(["IMG", "SVG", "svg", "PICTURE", "VIDEO", "CANVAS", "IFRAME"]);
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
const rand = (a: number, b: number) => a + Math.random() * (b - a);

// Model-sized tokens: a word with its trailing space, long words cut into pieces.
const tokenize = (text: string) => text.match(/[^\s]{1,6}\s*|\s+/g) ?? [text];

// Elements that draw a box of their own (border, fill, image) render as a visible frame,
// which reads as a component arriving; plain wrappers cost nothing.
function frameWeight(el: Element) {
    if (ATOMIC.has(el.tagName)) return 1;
    const s = getComputedStyle(el);
    const boxed = parseFloat(s.borderTopWidth) > 0 || parseFloat(s.borderLeftWidth) > 0 || s.backgroundColor !== "rgba(0, 0, 0, 0)";
    if (!boxed) return 0;
    const r = el.getBoundingClientRect();
    return r.width * r.height > 40000 ? 2 : 1; // a card, or a small control like a tag
}

export function generateIntro(roots: Element[], tail: Element[], onDone: () => void) {
    const ops: Op[] = [];
    const hidden: Element[] = [];
    const later: Element[] = []; // below the fold: held back, then shown whole at the end
    const texts: { node: Text; full: string }[] = [];

    // Plan first, measuring the finished layout; nothing changes until the plan is done.
    const plan = (el: Element) => {
        for (const child of [...el.childNodes]) {
            if (child.nodeType === Node.TEXT_NODE) {
                const node = child as Text;
                if (!node.data.trim()) continue;
                texts.push({ node, full: node.data });
                ops.push({ kind: "text", node, full: node.data, tokens: tokenize(node.data) });
                continue;
            }
            if (!(child instanceof Element)) continue;
            const r = child.getBoundingClientRect();
            if (r.width === 0 && r.height === 0) continue; // not shown at this width
            if (r.top >= innerHeight) {
                later.push(child);
                continue;
            }
            hidden.push(child);
            const atomic = ATOMIC.has(child.tagName);
            ops.push({ kind: "open", el: child, weight: frameWeight(child), atomic });
            if (!atomic) plan(child);
        }
    };
    // A root that starts below the fold (the work column on phones) waits whole, so its
    // empty frame never slides down while the screen above is written.
    roots = roots.filter((root) => {
        if (root.getBoundingClientRect().top < innerHeight) return true;
        later.push(root);
        return false;
    });
    // Each root enters the layout at its turn too, so the work column stays empty (not a
    // stray border) while the profile is written.
    roots.forEach((root, i) => {
        if (i > 0) ops.push({ kind: "pause", ms: 320 });
        hidden.push(root);
        ops.push({ kind: "open", el: root, weight: 0, atomic: false });
        plan(root);
    });

    // Apply: everything planned leaves the layout, every text starts empty.
    hidden.forEach((el) => el.setAttribute("data-gen", ""));
    later.forEach((el) => el.setAttribute("data-gen", ""));
    texts.forEach(({ node }) => (node.data = ""));
    tail.forEach((el) => el.setAttribute("data-gen-tail", ""));
    roots.forEach((el) => el.setAttribute("aria-busy", "true"));
    document.documentElement.classList.remove("agent-streaming");

    // The writing dot, in page coordinates, on top of the content.
    const host = document.querySelector(".canvas") ?? document.body;
    const caret = host.appendChild(document.createElement("div"));
    caret.className = "gen-caret";
    caret.setAttribute("aria-hidden", "true");
    const place = (x: number, y: number) => {
        caret.style.translate = `${Math.round(x + scrollX)}px ${Math.round(y + scrollY)}px`;
    };
    const placeAfterText = (node: Text) => {
        const range = document.createRange();
        range.selectNodeContents(node);
        const rects = range.getClientRects();
        const last = rects[rects.length - 1];
        if (last) place(last.right + 7, last.top + last.height / 2);
    };
    const placeInside = (el: Element) => {
        const r = el.getBoundingClientRect();
        if (ATOMIC.has(el.tagName)) return place(r.right + 9, r.top + r.height / 2);
        const s = getComputedStyle(el);
        place(r.left + parseFloat(s.paddingLeft) + 5, r.top + parseFloat(s.paddingTop) + Math.min(r.height, 22) / 2 + 2);
    };

    let finished = false;
    const finish = () => {
        if (finished) return;
        finished = true;
        texts.forEach(({ node, full }) => (node.data = full));
        [...hidden, ...later].forEach((el) => el.removeAttribute("data-gen"));
        tail.forEach((el) => el.removeAttribute("data-gen-tail"));
        roots.forEach((el) => el.removeAttribute("aria-busy"));
        hidden.forEach((el) => el.classList.remove("gen-fade"));
        caret.classList.add("gone");
        setTimeout(() => caret.remove(), 220);
        events.forEach((e) => removeEventListener(e, finish));
        document.removeEventListener("visibilitychange", onHide);
        clearTimeout(failsafe);
        onDone();
    };
    // Any input shows everything at once; so does a stuck run, or leaving the tab (timers
    // are throttled in the background, so it would crawl on return).
    const events = ["pointerdown", "keydown", "wheel", "touchstart"] as const;
    events.forEach((e) => addEventListener(e, finish, { once: true, passive: true }));
    const onHide = () => document.visibilityState === "hidden" && finish();
    document.addEventListener("visibilitychange", onHide);
    const failsafe = setTimeout(finish, 15000);

    (async () => {
        const first = ops.find((op) => op.kind === "open") as Extract<Op, { kind: "open" }> | undefined;
        if (first) {
            first.el.removeAttribute("data-gen");
            placeInside(first.el);
            first.el.setAttribute("data-gen", "");
        }
        await sleep(300); // time to first token: the dot waits where the answer will start

        for (const op of ops) {
            if (finished) return;
            if (op.kind === "pause") {
                await sleep(op.ms);
                continue;
            }
            if (op.kind === "open") {
                op.el.removeAttribute("data-gen");
                if (op.el.tagName === "IMG") op.el.classList.add("gen-fade");
                placeInside(op.el);
                // A new component costs the model a moment; plain wrappers barely any.
                if (op.weight === 2) await sleep(rand(90, 150));
                else if (op.weight === 1) await sleep(rand(12, 28));
                continue;
            }
            // Text grows at its end in bursts of 1–3 tokens, at an uneven rate.
            let written = "";
            for (let i = 0; i < op.tokens.length && !finished; ) {
                const n = 2 + Math.floor(Math.random() * 3);
                written += op.tokens.slice(i, i + n).join("");
                i += n;
                op.node.data = written;
                placeAfterText(op.node);
                let ms = rand(16, 32);
                if (/[.!?:]\s*$/.test(written)) ms += rand(30, 70);
                if (Math.random() < 0.03) ms += rand(120, 260); // network hiccup
                await sleep(ms);
            }
            op.node.data = op.full; // exact original, whitespace included
        }
        await sleep(200);
        finish();
    })();
}
