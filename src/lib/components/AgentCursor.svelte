<script lang="ts">
    import { onMount, tick } from "svelte";
    import { goto } from "$app/navigation";
    import CommandBar, { type Command } from "$lib/components/CommandBar.svelte";
    import { createFinder, marksIn, passagesOf, type Content, type Hit } from "$lib/agent/find";
    import { parseCard, type Card } from "$lib/content/connections";
    import type { AgentContent, AgentQuestion } from "$lib/types/portfolio";

    // A second, multiplayer-style cursor: the site's agent. It rests on the search field;
    // asked something in the command bar, it goes to the answer in one smooth move, draws a
    // selection round it and lights up the words that matched, noting each step. What it finds is always already on the page.

    let {
        content,
        page,
        name,
        openToWorkText,
        onAskAi,
        onFound,
        onRest,
        approach,
    }: {
        /** It is showing this card. */
        onFound?: (card: Card | null) => void;
        /** It has put its answer away. */
        onRest?: () => void;
        /** Brings an element to the reader first, when the page is zoomed out. */
        approach?: (el: Element) => Promise<void> | undefined;
        content: AgentContent;
        /** What is on the page, for the search. */
        page: Content;
        name: string;
        openToWorkText?: string;
        /** Opens the "ask an AI assistant" dialog, with the question or job posting that was
         * typed. Offered in the bar, so the agent is the page's one way in to AI. */
        onAskAi?: (text?: string) => void;
    } = $props();

    const finder = $derived(createFinder(passagesOf(page), { aliases: content.aliases, ignore: [name] }));
    let bar = $state<CommandBar>();
    export function open() {
        bar?.open();
    }
    /** Puts any answer away. */
    export function rest() {
        if (caption || steps.length || sel) dismiss();
    }
    /** Goes to a card and says why. */
    export function show(card: Card, why: string) {
        answer(async (t) => {
            const el =
                card.kind === "role"
                    ? containing(document.querySelector("#experience"), "h3", card.title)
                    : findCard(card.kind === "work" ? { work: card.title } : { project: card.title });
            if (!el) return "";
            onFound?.(card);
            await select(t, el, "select", clean(card.title));
            return why;
        });
    }

    type Box = { x: number; y: number; w: number; h: number };

    const cancelled = Symbol("cancelled");
    const check = (t: number) => {
        if (t !== run) throw cancelled;
    };
    const clean = (text: string | null | undefined, max = 30) => {
        const s = (text ?? "").replace(/\s+/g, " ").trim();
        return s.length > max ? `${s.slice(0, max - 1)}…` : s;
    };
    const containing = (scope: Element | null, selector: string, text: string) =>
        [...(scope?.querySelectorAll(selector) ?? [])].find((el) => el.textContent?.includes(text)) ?? null;

    // Questions come from content/agent.ts: each names what to show, and this turns it
    // into steps on the page. {name} is the owner's given name everywhere.
    const fill = (text: string, values: Record<string, string> = {}) =>
        text.replace(/\{(\w+)\}/g, (all, key: string) => (key === "name" ? name : (values[key] ?? all)));

    // The card a question points at, by (part of) its title.
    function findCard(show: { work: string } | { project: string }) {
        const [scope, title] = "work" in show ? ["#work", show.work] : ["#projects", show.project];
        const heading = containing(document.querySelector(scope), "h3", title);
        return heading?.closest("article, a") ?? null;
    }

    // A figure on the card: a metric row (number + label) or a line like "1.2k weekly downloads".
    function findDetail(card: Element, text: string) {
        const el = containing(card, "dl > div", text) ?? containing(card, "span, li", text);
        if (!el) return null;
        const value = el.querySelector("dd, strong")?.textContent ?? "";
        const label = el.matches("dl > div")
            ? `${el.querySelector("dd")?.textContent ?? ""} ${el.querySelector("dt")?.textContent ?? ""}`
            : (el.textContent ?? "");
        return { el, value: clean(value, 12), label: clean(label) };
    }

    async function showCard(t: number, q: AgentQuestion, show: { work: string; label?: string; detail?: string } | { project: string; label?: string; detail?: string }) {
        const card = findCard(show);
        if (!card) return "";
        onFound?.(parseCard((card as HTMLElement).dataset.card));
        await select(t, card, "select", show.label ?? clean(card.querySelector("h3")?.textContent));
        if (!show.detail) return fill(q.answer);
        const detail = findDetail(card, show.detail);
        if (!detail) return fill(q.fallback ?? q.answer);
        await select(t, detail.el, "read", detail.label, true);
        return detail.value || !q.fallback ? fill(q.answer, { detail: detail.value }) : fill(q.fallback);
    }

    async function showEmail(t: number, q: AgentQuestion) {
        const link = [...document.querySelectorAll<HTMLAnchorElement>('a[href^="mailto:"]')].find(
            (a) => a.getClientRects().length > 0,
        );
        const email = link?.href.replace(/^mailto:/, "").split("?")[0] ?? "";
        // Copy straight away, while the click still counts as the reader's gesture.
        const copied = email
            ? navigator.clipboard?.writeText(email).then(() => true, () => false) ?? Promise.resolve(false)
            : Promise.resolve(false);
        if (!link) return "";
        onFound?.(null);
        await select(t, link, "select", clean(link.textContent));
        const ok = await copied;
        if (ok) {
            step("copy", email);
            void click();
        }
        const tail = openToWorkText ? ` ${openToWorkText}` : "";
        return fill(ok ? q.answer : (q.fallback ?? q.answer), { email }) + tail;
    }

    // Where a search result is on the page. Opens what hides it: a role's details, or the
    // rest of a skill group. Null when the page doesn't show it.
    async function locate({ passage: { target, title, text }, stems }: Hit): Promise<Element | null> {
        const exact = (scope: string, selector: string, text: string) =>
            [...document.querySelectorAll(`${scope} ${selector}`)].find((el) => ownText(el) === text) ?? null;
        // Its own words only: an icon can add letters.
        const ownText = (el: Element) =>
            [...el.childNodes].map((n) => (n.nodeType === Node.TEXT_NODE ? n.textContent : "")).join("").trim();
        if (target.kind === "work" || target.kind === "project") {
            return findCard(target.kind === "work" ? { work: target.title } : { project: target.title });
        }
        if (target.kind === "group") return exact("#skills", "h3", target.title);
        if (target.kind === "skill") {
            const item = exact("#skills", "li", target.name);
            if (item?.hasAttribute("hidden")) {
                item.closest("ul")?.querySelector<HTMLElement>("button[aria-expanded='false']")?.click();
                await tick();
            }
            return item;
        }
        if (target.kind === "post") {
            return document.querySelector(`#blog a[href="/blog/${target.slug}"]`)?.closest("article") ?? null;
        }
        const role = containing(document.querySelector("#experience"), "h3", target.company)?.closest("li");
        if (!role) return null;
        const details = role.querySelector("details");
        if (target.kind === "role") {
            // Whichever line of the role holds the match: its summary, its name, or its stack.
            if (marksIn(text, stems).length) return role.querySelector(":scope > h3 + p");
            if (marksIn(title, stems).length) return role.querySelector("h3");
            if ([...stems].every((s) => /^\d{4}$/.test(s))) return role.querySelector("p");
            const stack = details?.querySelector(":scope > p:last-child");
            if (details && stack && marksIn(stack.textContent ?? "", stems).length) {
                details.open = true;
                return stack;
            }
            return role.querySelector("h3");
        }
        if (details) details.open = true;
        return role.querySelectorAll("details > ul > li")[target.index] ?? null;
    }

    // Light up the words that matched, where they stand, without touching the page's markup.
    const LIT = "agent-match";
    function light(el: Element, stems: Set<string>) {
        if (!("highlights" in CSS)) return;
        const ranges: Range[] = [];
        const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
        for (let node = walker.nextNode(); node; node = walker.nextNode()) {
            for (const [from, to] of marksIn(node.textContent ?? "", stems)) {
                const range = new Range();
                range.setStart(node, from);
                range.setEnd(node, to);
                ranges.push(range);
            }
        }
        CSS.highlights.set(LIT, new Highlight(...ranges));
    }

    // Go to one of the results. The rest that are on the page stay one press away.
    function showHit(hits: Hit[], index: number, asked: { question: string; missing: string[] }) {
        const hit = hits[index];
        const { target } = hit.passage;
        if (target.kind === "post" && !target.onPage) {
            goto(`/blog/${target.slug}`);
            return;
        }
        const here = hits.filter(({ passage: { target: t } }) => t.kind !== "post" || t.onPage);
        const at = here.indexOf(hit);
        const following = here[(at + 1) % here.length];
        answer(
            async (t) => {
                step("search", `${finder.size} passages`);
                const el = await locate(hit);
                if (!el) return "";
                onFound?.(
                    target.kind === "work" || target.kind === "project"
                        ? { kind: target.kind, title: hit.passage.title }
                        : target.kind === "role" || target.kind === "highlight"
                          ? { kind: "role", title: target.company }
                          : null,
                );
                // Lit before the trip, so the words are already glowing as they arrive.
                light(el, hit.stems);
                await select(t, el, "read", clean(hit.passage.title));
                const count = here.length > 1 ? `Match ${at + 1} of ${here.length} on this page` : "The one match on this page";
                const also = target.kind === "skill" && hit.passage.text ? ` ${hit.passage.text}` : "";
                const missing = asked.missing.length ? ` Nothing here mentions “${clean(asked.missing[0], 24)}”.` : "";
                return `${count} for “${clean(asked.question, 40)}”.${also}${missing}`;
            },
            here.length > 1 ? () => showHit(here, here.indexOf(following), asked) : undefined,
        );
    }

    const questions: Command[] = $derived(
        content.questions.map((q, i) => ({
            id: `q${i}`,
            label: fill(q.ask),
            words: "email" in q.show ? "contact email mail hire hiring reach message touch available copy" : "",
            run: () => answer((t) => ("email" in q.show ? showEmail(t, q) : showCard(t, q, q.show))),
        })),
    );
    const actions: Command[] = $derived([
        {
            id: "resume",
            label: "Open the resume",
            words: "cv pdf download",
            meta: "PDF",
            icon: "file" as const,
            run: () => window.open("/resume.pdf", "_blank", "noopener"),
        },
        ...(onAskAi
            ? [{ id: "ai", label: `Ask Claude or ChatGPT about ${name}`, words: "ai gemini", icon: "ai" as const, run: () => onAskAi() }]
            : []),
    ]);

    // Cursor tip in page coordinates, so it scrolls with the content it points at.
    let x = $state(0);
    let y = $state(0);
    let tilt = $state(0);
    let shown = $state(false);
    let clicking = $state(false);
    let message = $state("");
    let sel = $state<Box | null>(null);
    let parentSel = $state<Box | null>(null);
    let selLabel = $state("");
    let parentLabel = $state("");
    let steps = $state<{ verb: string; text: string }[]>([]);
    let caption = $state<{ text: string; footer: string; collapsed: boolean; next?: () => void } | null>(null);
    // At rest the agent sits on the search field's icon (viewport coordinates, fixed),
    // and only goes out into the page when asked something.
    let docked = $state(false);
    let home = $state({ x: 0, y: 0 });
    // Bubbles open to the right of the cursor, or to its left when it is heading for the right
    // edge (on a phone, past the middle). Decided once per move, so a bubble never swaps sides
    // on the way. Then `nudge` slides it sideways so it never leaves the screen. Both are plain
    // arithmetic: nothing is measured while the cursor moves.
    let vw = $state(1440);
    let flip = $state(false);
    let tagWidth = $state(0);
    const EDGE = 8;
    const nudge = $derived.by(() => {
        const left = flip ? x + 6 - tagWidth : x + 14;
        if (left + tagWidth > vw - EDGE) return Math.max(EDGE, vw - EDGE - tagWidth) - left;
        return left < EDGE ? EDGE - left : 0;
    });
    // A selection's label sits just above its box; where the phone's sticky header would
    // cover it, it tucks inside the box's corner instead.
    let headerBottom = $state(0);
    let sy = $state(0);
    const tucked = (box: Box | null) => !!box && box.y - sy - 28 < headerBottom;
    // A tucked label stays just below the header while its box scrolls under it, like a
    // sticky heading, and hides once the box has gone behind the header.
    const LABEL_H = 26;
    const tuckTop = (box: Box | null) => (box ? Math.max(6, headerBottom + 6 - (box.y - sy)) : 6);
    const tuckGone = (box: Box | null) => !!box && tuckTop(box) > box.h - LABEL_H - 6;
    let tagEl = $state<HTMLElement>();
    // On a phone the selection can end at the very edge: keep the whole arrow on screen.
    const arrowShift = $derived(docked ? 0 : Math.min(0, vw - 26 - x));

    let reduced = false;
    let run = 0;
    let anim = 0;
    let moving = $state(false);
    let holdUntil = 0;
    // The reader started scrolling: the agent stops steering the page.
    let released = false;
    let selEl: Element | null = null;
    let parentEl: Element | null = null;

    const wait = (ms: number) => new Promise((r) => setTimeout(r, reduced ? 0 : ms));

    const inOut = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);

    // One timeline for everything that moves: each frame scrolls the page, moves the cursor
    // and reports progress together, so nothing drifts or waits for the scroll to stop. The
    // path is worked out on screen, so the cursor stays in view while the page runs under it.
    function travel(goal: { x: number; y: number }, opts: { ms: number; scroll?: number; bow?: number; onFrame?: (e: number) => void }) {
        const id = ++anim;
        const s0 = scrollY;
        const s1 = Math.max(0, Math.min(document.documentElement.scrollHeight - innerHeight, s0 + (opts.scroll ?? 0)));
        const x0 = x;
        const y0 = y - s0;
        const finish = () => {
            x = goal.x;
            y = goal.y;
            tilt = 0;
            moving = false;
            sy = scrollY;
        };
        if (reduced) {
            window.scrollTo({ top: s1, behavior: "instant" });
            finish();
            opts.onFrame?.(1);
            return Promise.resolve();
        }
        const dx = goal.x - x0;
        const dy = goal.y - s1 - y0;
        const dist = Math.hypot(dx, dy) || 1;
        const bow = Math.min(dist * 0.14, 90) * (opts.bow ?? 1) * (dx >= 0 ? -1 : 1);
        const cx = x0 + dx / 2 + (-dy / dist) * bow;
        const cy = dy / 2 + (dx / dist) * bow;
        moving = true;
        return new Promise<void>((resolve) => {
            let t0 = 0;
            let lastX = x0;
            const frame = (now: number) => {
                if (id !== anim) return resolve();
                t0 ||= now;
                const t = Math.min(1, (now - t0) / opts.ms);
                const e = inOut(t);
                if (s1 !== s0 && !released) window.scrollTo({ top: s0 + (s1 - s0) * e, behavior: "instant" });
                const s = scrollY;
                sy = s;
                const u = 1 - e;
                const toY = goal.y - (released ? s : s1);
                x = u * u * x0 + 2 * u * e * cx + e * e * goal.x;
                y = s + u * u * y0 + 2 * u * e * (y0 + cy) + e * e * toY;
                const lean = Math.max(-10, Math.min(10, (x - lastX) * 0.5));
                tilt += (lean - tilt) * 0.2;
                lastX = x;
                if (t === 1) finish();
                opts.onFrame?.(e);
                if (t < 1) requestAnimationFrame(frame);
                else resolve();
            };
            requestAnimationFrame(frame);
        });
    }

    async function click() {
        clicking = true;
        await wait(260);
        clicking = false;
    }

    function step(verb: string, text: string) {
        steps = [...steps, { verb, text }];
    }

    // Page coordinates of an element, measured now.
    function pageBox(el: Element) {
        const r = el.getBoundingClientRect();
        return { left: r.left + scrollX, top: r.top + scrollY, right: r.right + scrollX, bottom: r.bottom + scrollY, h: r.height };
    }
    function padded(el: Element, pad: number): Box {
        const b = pageBox(el);
        return { x: b.left - pad, y: b.top - pad, w: b.right - b.left + pad * 2, h: b.bottom - b.top + pad * 2 };
    }

    // The bar that stays at the top of the content: the header on phones, the search field on
    // wide screens.
    function barBottom() {
        const bars = [...document.querySelectorAll("[data-page-bar]")].map((el) => el.getBoundingClientRect());
        return Math.max(0, ...bars.filter((r) => r.height > 0).map((r) => r.bottom));
    }
    // The selection label sits ~28px above its box, so that needs room too.
    function insets() {
        return { top: barBottom() + 32, bottom: innerHeight - 8 };
    }

    // How far the page must scroll to show an element well; 0 when it already does. The caption
    // hangs off the bottom edge, so tall elements land with that edge in view.
    function scrollFor(el: Element) {
        const r = el.getBoundingClientRect();
        const { top } = insets();
        const tall = r.height > innerHeight * 0.5;
        const fits = tall
            ? r.bottom > innerHeight * 0.35 && r.bottom < innerHeight * 0.62
            : r.top > Math.max(72, top) && r.bottom < innerHeight * 0.62;
        if (fits) return 0;
        return tall ? r.bottom - innerHeight * 0.55 : r.top - Math.max(innerHeight * 0.25, top);
    }

    function clearSelection() {
        sel = parentSel = null;
        selEl = parentEl = null;
        selLabel = parentLabel = "";
        if ("highlights" in CSS) CSS.highlights.delete(LIT);
    }

    // Fly to the element's top-left corner while the page scrolls to it, then draw the selection
    // out to the bottom-right one, with its name as a label. A nested selection keeps the outer
    // one, label and all, as a dimmer parent.
    async function select(t: number, el: Element, verb: string, text: string, nested = false) {
        if (nested && selEl) {
            parentSel = sel;
            parentEl = selEl;
            parentLabel = selLabel;
        }
        selEl = null;
        selLabel = "";
        const before = scrollY;
        const near = nested ? undefined : approach?.(el);
        if (near) {
            // The page has just moved under the cursor: keep it where it is on screen.
            y += scrollY - before;
            step("zoom", el.closest("section[id]") ? `#${el.closest("section[id]")!.id}` : "in");
            await near;
            check(t);
        }
        // A figure at the top of a tall card can be behind the header: bring it down.
        const scroll = nested && el.getBoundingClientRect().top >= insets().top ? 0 : scrollFor(el);
        if (scroll) step("scroll", el.closest("section[id]")?.id ? `#${el.closest("section[id]")!.id}` : "to it");
        const box = padded(el, nested ? 5 : 8);
        flip = box.x + box.w > vw - Math.min(320, vw / 2);
        if (nested) sel = null;
        const far = Math.hypot(box.x - x, box.y - y);
        await travel(box, { scroll, ms: nested ? (scroll ? 420 : 260) : Math.min(720, 380 + far * 0.12) });
        check(t);
        step(verb, text);
        sel = { ...box, w: 0, h: 0 };
        await travel(
            { x: box.x + box.w, y: box.y + box.h },
            {
                bow: 0,
                ms: Math.min(440, 240 + Math.hypot(box.w, box.h) * 0.16),
                onFrame: () => (sel = { ...box, w: Math.max(0, x - box.x), h: Math.max(0, y - box.y) }),
            },
        );
        check(t);
        selEl = el;
        selLabel = text;
        resync();
        if (!nested) await wait(60);
    }

    // Keep selections on their elements when the page scrolls or reflows; the sidebar is
    // sticky, so its links move in page coordinates.
    function resync() {
        if (moving) return;
        if (parentEl) parentSel = padded(parentEl, 8);
        if (selEl) {
            sel = padded(selEl, parentEl ? 5 : 8);
            x = sel.x + sel.w;
            y = sel.y + sel.h;
        }
    }

    // The icon of whichever launcher is showing, where the agent rests.
    function homePoint() {
        const icon = [...document.querySelectorAll(".agent-launch svg")]
            .map((el) => el.getBoundingClientRect())
            .find((r) => r.width > 0);
        return icon ? { x: icon.left + 1.5, y: icon.top + 1 } : { x: innerWidth - 40, y: 30 };
    }
    function dock() {
        home = homePoint();
        tilt = 0;
        docked = true;
    }
    // Same spot on screen, now in page coordinates, ready to fly.
    function undock() {
        if (!docked) return;
        x = home.x + scrollX;
        y = home.y + scrollY;
        docked = false;
    }
    async function goHome() {
        const t = run;
        const h = homePoint();
        await travel({ x: h.x + scrollX, y: h.y + scrollY }, { ms: 420 });
        if (t !== run || caption || sel) return;
        dock();
    }

    async function answer(work: (t: number) => Promise<string>, next?: () => void) {
        const t = ++run;
        const started = performance.now();
        released = false;
        steps = [];
        caption = null;
        message = "";
        clearSelection();
        undock();
        // Leave from the bar's own cursor, where the reader was just looking.
        const from = bar?.leftFrom();
        if (from) {
            x = from.x + scrollX;
            y = from.y + scrollY;
        }
        shown = true;
        try {
            const text = await work(t);
            check(t);
            if (!text) return dismiss();
            const secs = ((performance.now() - started) / 1000).toFixed(1);
            caption = { text, footer: `${steps.length} ${steps.length === 1 ? "step" : "steps"} · ${secs}s`, collapsed: false, next };
            message = text;
            steps = [];
            // From the keyboard, Enter again goes on to the next match.
            if (document.activeElement?.matches(".agent-launch")) focusNext = true;
            holdUntil = performance.now() + 1500;
            void keepAnswerInView(t);
        } catch (e) {
            if (e !== cancelled) throw e;
        }
    }

    // The answer hangs below the cursor. Scroll just enough that it stays on screen, without
    // pushing the label under the header.
    async function keepAnswerInView(t: number) {
        await tick();
        if (t !== run || !tagEl || released) return;
        const overflow = tagEl.getBoundingClientRect().bottom - insets().bottom;
        if (overflow > 0) await travel({ x, y }, { ms: 280, scroll: overflow });
        if (t === run) resync();
    }

    // An answer stays until the reader closes it, collapses it, presses Esc or asks again,
    // so there is time to read it and the selection it points at.
    function dismiss() {
        steps = [];
        caption = null;
        message = "";
        onRest?.();
        clearSelection();
        run++;
        goHome();
    }
    // The button that was pressed disappears, so focus moves to its counterpart (or the
    // search field) instead of falling back to the top of the page.
    async function moveFocus(selector: string) {
        await tick();
        [...document.querySelectorAll<HTMLElement>(selector)]
            .find((el) => el.getClientRects().length > 0)
            ?.focus({ preventScroll: true });
    }
    function collapse(collapsed: boolean) {
        if (!caption) return;
        caption = { ...caption, collapsed };
        moveFocus(collapsed ? ".agent-pill" : ".agent-caption .agent-icon");
    }
    function close() {
        const hadFocus = document.activeElement?.closest(".agent-caption, .agent-pill");
        dismiss();
        if (hadFocus) moveFocus(".agent-launch");
    }
    function goNext() {
        const next = caption?.next;
        // The button goes away while the agent travels; its answer brings a new one.
        const again = document.activeElement?.closest(".agent-next");
        next?.();
        if (again) focusNext = true;
    }
    let focusNext = false;
    $effect(() => {
        if (caption && focusNext) {
            focusNext = false;
            moveFocus(".agent-next, .agent-caption .agent-icon");
        }
    });

    onMount(() => {
        reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
        vw = document.documentElement.clientWidth;
        dock();
        shown = true;

        let frame = 0;
        const onScroll = () => {
            if ((sel || parentSel) && !moving) sy = scrollY;
            if (frame || !selEl) return;
            frame = requestAnimationFrame(() => {
                frame = 0;
                resync();
            });
        };

        const onKey = (e: KeyboardEvent) => {
            if ((e.metaKey || e.ctrlKey) && !e.altKey && !e.shiftKey && e.key.toLowerCase() === "k") {
                // Leave it alone while another dialog is open.
                if (document.querySelector("dialog[open]:not(.bar)")) return;
                e.preventDefault();
                bar?.toggle();
            } else if (e.key === "Escape" && !document.querySelector("dialog[open]") && (caption || steps.length)) close();
        };

        // A picture that loads late can push the answer away: follow it, and for a moment after
        // the jump keep it in view too, unless the reader has started scrolling.
        const reflow = new ResizeObserver(() => {
            if (!selEl) return;
            resync();
            if (caption && performance.now() < holdUntil) {
                const scroll = moving ? 0 : scrollFor(selEl);
                if (Math.abs(scroll) > 40) window.scrollBy({ top: scroll, behavior: "instant" });
                resync();
                if (!moving) void keepAnswerInView(run);
            }
        });
        reflow.observe(document.body);
        const letGo = () => {
            holdUntil = 0;
            released = true;
        };
        addEventListener("wheel", letGo, { passive: true });
        addEventListener("touchmove", letGo, { passive: true });

        addEventListener("keydown", onKey);
        addEventListener("scroll", onScroll, { passive: true });
        addEventListener("resize", onScroll, { passive: true });
        const measureHeader = () => {
            headerBottom = barBottom();
        };
        measureHeader();
        const onResize = () => {
            if (docked) home = homePoint();
            measureHeader();
            vw = document.documentElement.clientWidth;
        };
        addEventListener("resize", onResize, { passive: true });
        return () => {
            cancelAnimationFrame(frame);
            anim++;
            clearSelection();
            reflow.disconnect();
            removeEventListener("wheel", letGo);
            removeEventListener("touchmove", letGo);
            removeEventListener("keydown", onKey);
            removeEventListener("scroll", onScroll);
            removeEventListener("resize", onScroll);
            removeEventListener("resize", onResize);
        };
    });
</script>

<!-- The arrow and captions are decoration (words are announced from the live region
     below); only the answer controls are interactive. -->
<aside class="spot" aria-label={`${name}'s agent`}>
<div class="agent-layer">
    {#if parentSel}
        <div
            class="agent-marquee parent"
            style:transform={`translate(${parentSel.x}px, ${parentSel.y}px)`}
            style:width={`${parentSel.w}px`}
            style:height={`${parentSel.h}px`}
        >
            {#if parentLabel}<span
                    class="sel-label"
                    class:tucked={tucked(parentSel)}
                    class:gone={tucked(parentSel) && tuckGone(parentSel)}
                    style:top={tucked(parentSel) ? `${tuckTop(parentSel)}px` : undefined}>{parentLabel}</span
                >{/if}
        </div>
    {/if}
    {#if sel}
        <div
            class="agent-marquee"
            class:quiet={caption?.collapsed}
            style:transform={`translate(${sel.x}px, ${sel.y}px)`}
            style:width={`${sel.w}px`}
            style:height={`${sel.h}px`}
        >
            {#if selLabel}<span
                    class="sel-label"
                    class:tucked={tucked(sel)}
                    class:gone={tucked(sel) && tuckGone(sel)}
                    style:top={tucked(sel) ? `${tuckTop(sel)}px` : undefined}>{selLabel}</span
                >{/if}
            <span class="corner tl"></span><span class="corner tr"></span>
            <span class="corner bl"></span><span class="corner br"></span>
        </div>
    {/if}

    <div
        class="agent"
        class:shown
        class:docked
        class:moving
        class:flip
        style:transform={docked ? `translate(${home.x}px, ${home.y}px)` : `translate(${x}px, ${y}px)`}
    >
        <div class="agent-body" class:clicking>
            <span class="agent-click"></span>
            <svg class="agent-arrow" style:rotate={`${tilt}deg`} style:translate={arrowShift ? `${arrowShift}px 0` : undefined} aria-hidden="true" viewBox="0 0 20 24" width="20" height="24">
                <path d="M2.5 1.8v17.4l4.7-4.4 3.3 7.4 3.1-1.4-3.3-7.2h6.4z" />
            </svg>
            <div class="agent-tag" bind:this={tagEl} bind:offsetWidth={tagWidth} style:translate={nudge ? `${nudge}px 0` : undefined}>
                {#if caption}
                    {#if caption.collapsed}
                        <button
                            type="button"
                            class="agent-pill"
                            aria-expanded="false"
                            onclick={() => collapse(false)}
                        >
                            <svg viewBox="0 0 20 24" width="9" height="11" aria-hidden="true">
                                <path d="M2.5 1.8v17.4l4.7-4.4 3.3 7.4 3.1-1.4-3.3-7.2h6.4z" />
                            </svg>
                            Show answer
                        </button>
                    {:else}
                        <div
                            class="agent-caption"
                            role="group"
                            aria-label="The agent's answer"
                        >
                            <!-- Typed by CSS alone: every letter is in place from the start, so the
                                 bubble never resizes, and they appear one after another. -->
                            <p class="agent-type" style:--pace={`${Math.min(9, 800 / caption.text.length)}ms`} aria-hidden="true"
                                >{#each caption.text as letter, i}<span style:--i={i}>{letter}</span>{/each}</p
                            >
                            <div class="agent-caption-foot">
                                <span class="agent-ran" aria-hidden="true">{caption.footer}</span>
                                {#if caption.next}
                                    <button type="button" class="agent-next" onclick={goNext}>Next match</button>
                                {/if}
                                <button
                                    type="button"
                                    class="agent-icon"
                                    aria-label="Collapse the answer"
                                    aria-expanded="true"
                                    onclick={() => collapse(true)}
                                >
                                    <svg viewBox="0 0 16 16" aria-hidden="true"><path d="M4 8h8" /></svg>
                                </button>
                                <button type="button" class="agent-icon" aria-label="Close the answer" onclick={close}>
                                    <svg viewBox="0 0 16 16" aria-hidden="true"><path d="M4.5 4.5l7 7M11.5 4.5l-7 7" /></svg>
                                </button>
                            </div>
                        </div>
                    {/if}
                {:else if steps.length}
                    <ol class="agent-steps" aria-hidden="true">
                        {#each steps.slice(-3) as s, i (s)}
                            <li class:current={i === Math.min(steps.length, 3) - 1}>
                                <span class="verb">{s.verb}</span>
                                <span class="what">{s.text}</span>
                            </li>
                        {/each}
                    </ol>
                {/if}
            </div>
        </div>
    </div>
</div>

<p class="sr-only" aria-live="polite">{message}</p>

</aside>

<CommandBar
    bind:this={bar}
    placeholder={fill(content.placeholder)}
    {finder}
    {questions}
    {actions}
    onHit={showHit}
    onAsk={onAskAi}
/>

<style>
    /* A page-sized layer in page coordinates that clips the cursor when it waits off the
       right edge, so it never widens the page. */
    :global(body) {
        position: relative;
    }
    .agent-layer {
        position: absolute;
        inset: 0;
        z-index: 30;
        overflow: clip;
        pointer-events: none;
    }
    .agent {
        position: absolute;
        top: 0;
        left: 0;
        opacity: 0;
        transition: opacity 200ms;
    }
    .agent.shown {
        opacity: 1;
    }
    .agent-body {
        position: relative;
        transform-origin: 3px 2px;
        transition: scale 120ms;
    }
    .moving {
        will-change: transform;
    }
    .agent-body.clicking {
        scale: 0.86;
    }
    /* A ring that spreads from the tip on each click. */
    .agent-click {
        position: absolute;
        top: -10px;
        left: -10px;
        width: 24px;
        height: 24px;
        border: 1.5px solid var(--accent);
        border-radius: 50%;
        opacity: 0;
    }
    .clicking .agent-click {
        animation: click-ring 420ms cubic-bezier(0.22, 1, 0.36, 1);
    }
    .agent-arrow {
        display: block;
        fill: var(--accent);
        stroke: #0b1a22;
        stroke-width: 1.3;
        stroke-linejoin: round;
        filter: drop-shadow(0 2px 3px rgb(0 0 0 / 0.45));
    }
    /* At rest: the arrow melts into the search field's icon. */
    .agent.docked {
        position: fixed;
    }
    .agent-arrow {
        transform-origin: 3px 2px;
        transition:
            opacity 220ms,
            rotate 260ms cubic-bezier(0.22, 1, 0.36, 1);
    }
    /* In flight the lean is set every frame, so it must not also be eased. */
    .moving .agent-arrow {
        transition: opacity 220ms;
    }
    .agent.docked .agent-arrow {
        opacity: 0;
    }
    .agent-tag {
        position: absolute;
        top: 20px;
        left: 14px;
        width: max-content;
        max-width: 18rem;
    }
    .flip .agent-tag {
        left: auto;
        right: 14px;
        text-align: right;
    }
    /* The log and the answer share one panel: same place, same width, so one turns into the
       other instead of being swapped for it. */
    .agent-caption,
    .agent-steps {
        width: min(17rem, calc(100vw - 2rem));
        min-height: 4.75rem;
        margin: 0.35rem 0 0;
        padding: 0.7rem 0.85rem;
        border: 1px solid var(--edge);
        border-radius: 0.75rem;
        text-align: left;
        background: var(--bg);
        color: var(--t1);
        font-size: 0.8125rem;
        line-height: 1.5;
        box-shadow:
            inset 0 1px 0 light-dark(transparent, rgb(255 255 255 / 0.05)),
            0 1px 3px rgb(0 0 0 / 0.2),
            0 18px 44px -14px light-dark(rgb(0 0 0 / 0.3), rgb(0 0 0 / 0.8));
    }
    .agent-steps {
        display: grid;
        align-content: start;
        gap: 0.2rem;
        list-style: none;
        font-family: var(--mono);
        font-size: 0.6875rem;
        animation: panel-in 180ms cubic-bezier(0.22, 1, 0.36, 1) both;
    }
    .agent-steps li {
        display: flex;
        align-items: center;
        gap: 0.5rem;
        color: var(--t2);
        white-space: nowrap;
        animation: step-in 260ms cubic-bezier(0.22, 1, 0.36, 1) both;
    }
    .agent-steps li::before {
        content: "";
        width: 5px;
        height: 5px;
        flex: none;
        border-radius: 50%;
        background: var(--t3);
    }
    .agent-steps li.current {
        color: var(--t1);
    }
    .agent-steps li.current::before {
        background: var(--accent-ink);
        box-shadow: 0 0 8px var(--accent-glow);
    }
    .agent-steps .verb {
        width: 3rem;
        flex: none;
        color: var(--t2);
    }
    .agent-steps .what {
        overflow: hidden;
        text-overflow: ellipsis;
    }
    .agent-type span {
        animation: type-in 90ms calc(var(--i) * var(--pace)) linear both;
    }
    .agent-ran {
        margin-right: auto;
        color: var(--t2);
        font-family: var(--mono);
        font-size: 0.6875rem;
    }
    .flip .agent-caption,
    .flip .agent-pill {
        margin-left: auto;
    }
    .agent-caption,
    .agent-pill {
        pointer-events: auto;
    }
    .agent-caption-foot {
        display: flex;
        align-items: center;
        gap: 0.1rem;
        margin: 0.3rem -0.4rem -0.35rem 0;
    }
    /* Small square icon buttons: collapse and close. */
    .agent-icon {
        display: inline-grid;
        place-items: center;
        width: 1.6rem;
        height: 1.6rem;
        cursor: pointer;
        border: 0;
        border-radius: 0.35rem;
        background: transparent;
        color: var(--t2);
        transition:
            background-color 150ms,
            color 150ms;
    }
    .agent-icon:hover {
        background: var(--on);
        color: var(--t1);
    }
    .agent-icon svg {
        width: 0.9rem;
        height: 0.9rem;
        fill: none;
        stroke: currentColor;
        stroke-width: 1.6;
        stroke-linecap: round;
    }
    /* A collapsed answer: one quiet pill under a faded selection. */
    .agent-pill {
        display: flex;
        width: max-content;
        margin-top: 0.35rem;
        align-items: center;
        gap: 0.35rem;
        cursor: pointer;
        padding: 0.2rem 0.6rem;
        border: 1px solid var(--edge);
        border-radius: 999px;
        background: var(--bg);
        color: var(--t1);
        font-size: 0.75rem;
        font-weight: 600;
        animation: chips-in 200ms cubic-bezier(0.22, 1, 0.36, 1) both;
    }
    .agent-pill:hover {
        border-color: var(--accent-ink);
        color: var(--t1);
    }
    .agent-pill svg {
        fill: var(--accent);
    }
    .agent-marquee.quiet {
        border-style: dashed;
        border-color: color-mix(in oklab, var(--accent) 45%, transparent);
        background: transparent;
    }
    .agent-marquee.quiet .corner {
        display: none;
    }
    .agent-caption p {
        margin: 0;
    }
    .agent-next {
        cursor: pointer;
        height: 1.6rem;
        padding: 0 0.45rem;
        border-radius: 0.35rem;
        color: var(--accent-ink);
        font-size: 0.75rem;
        font-weight: 600;
    }
    .agent-next:hover {
        background: var(--color-control-hover);
    }
    .agent-icon:focus-visible,
    .agent-pill:focus-visible,
    .agent-next:focus-visible {
        outline: 2px solid var(--accent-ink);
        outline-offset: 2px;
    }

    .agent-marquee {
        position: absolute;
        top: 0;
        left: 0;
        border: 1px solid color-mix(in oklab, var(--accent-ink) 80%, transparent);
        border-radius: 0.6rem;
        background: color-mix(in oklab, var(--accent) 6%, transparent);
        box-shadow: 0 0 36px -10px color-mix(in oklab, var(--accent-glow) 45%, transparent);
        will-change: transform, width, height;
    }
    /* The selection's name, on its top-left corner like a layer name in a design tool. */
    .sel-label {
        position: absolute;
        bottom: calc(100% + 6px);
        left: -1.5px;
        max-width: min(22rem, 100%);
        overflow: hidden;
        padding: 0.1rem 0.45rem;
        border: 1px solid var(--edge);
        border-radius: 0.375rem;
        background: var(--bg);
        color: var(--accent-ink);
        font-size: 0.75rem;
        font-weight: 550;
        line-height: 1.4;
        white-space: nowrap;
        text-overflow: ellipsis;
        animation: chips-in 200ms cubic-bezier(0.22, 1, 0.36, 1) both;
    }
    .sel-label.tucked {
        bottom: auto;
        top: 6px;
        left: 6px;
    }
    .sel-label.gone {
        visibility: hidden;
    }
    .agent-marquee.parent .sel-label {
        color: var(--t2);
    }
    .agent-marquee.quiet .sel-label {
        display: none;
    }
    .agent-marquee.parent {
        border-style: dashed;
        border-color: color-mix(in oklab, var(--accent) 45%, transparent);
        background: transparent;
    }
    .corner {
        position: absolute;
        width: 6px;
        height: 6px;
        border: 1px solid var(--accent-ink);
        border-radius: 1px;
        background: var(--color-page);
    }
    .tl { top: -3.5px; left: -3.5px; }
    .tr { top: -3.5px; right: -3.5px; }
    .bl { bottom: -3.5px; left: -3.5px; }
    .br { bottom: -3.5px; right: -3.5px; }

    @keyframes chips-in {
        from {
            opacity: 0;
            translate: 0 6px;
        }
    }
    @keyframes panel-in {
        from {
            opacity: 0;
        }
    }
    @keyframes step-in {
        from {
            opacity: 0;
            translate: 0 5px;
        }
    }
    @keyframes type-in {
        from {
            opacity: 0;
        }
    }
    @keyframes click-ring {
        from {
            opacity: 0.9;
            scale: 0.3;
        }
        to {
            opacity: 0;
            scale: 1.4;
        }
    }
    @media (prefers-reduced-motion: reduce) {
        .agent-body {
            transition: none;
        }
        .agent-caption > *,
        .agent-pill,
        .agent-steps,
        .agent-steps li,
        .agent-type span,
        .sel-label,
        .agent-click {
            animation: none;
        }
    }
    /* The words that matched, lit where they stand. */
    :global(::highlight(agent-match)) {
        background-color: color-mix(in oklab, var(--accent) 32%, transparent);
        color: var(--color-ink-17);
    }
</style>
