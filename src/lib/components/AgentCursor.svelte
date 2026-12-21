<script lang="ts">
    import { onMount, tick } from "svelte";
    import type { AgentContent, AgentQuestion } from "$lib/types/portfolio";

    // A second, multiplayer-style cursor: the site's agent. It shares the page with the
    // reader and answers a few fixed questions by doing the work in front of them: it
    // scrolls, opens, selects and copies, and shows each step as it goes. Every answer is
    // fixed text about content on the page.

    let {
        content,
        name,
        openToWorkText,
        onAskAi,
    }: {
        content: AgentContent;
        name: string;
        openToWorkText?: string;
        /** Opens the "ask an AI assistant" dialog: offered in the dock's menu, so the agent
         * is the page's one way in to AI. */
        onAskAi?: () => void;
    } = $props();

    type Box = { x: number; y: number; w: number; h: number };
    type Question = { id: string; ask: string; run: (t: number) => Promise<string> };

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
        await select(t, link, "select", clean(link.textContent));
        const ok = await copied;
        if (ok) {
            step("copy", email);
            await click();
        }
        const tail = openToWorkText ? ` ${openToWorkText}` : "";
        return fill(ok ? q.answer : (q.fallback ?? q.answer), { email }) + tail;
    }

    const questions: Question[] = $derived(
        content.questions.map((q, i) => ({
            id: `q${i}`,
            ask: fill(q.ask),
            run: (t: number) => ("email" in q.show ? showEmail(t, q) : showCard(t, q, q.show)),
        })),
    );

    const sectionNotes: Record<string, string> = $derived(
        Object.fromEntries(Object.entries(content.notes).flatMap(([id, note]) => (note ? [[id, fill(note)]] : []))),
    );

    // Cursor tip in page coordinates, so it scrolls with the content it points at.
    let x = $state(0);
    let y = $state(0);
    let tilt = $state(0);
    let shown = $state(false);
    let clicking = $state(false);
    let message = $state("");
    let typed = $state("");
    let chips = $state(false);
    let menuOpen = $state(false);
    let off = $state(false);
    let steps = $state<{ verb: string; text: string }[]>([]);
    let sel = $state<Box | null>(null);
    let parentSel = $state<Box | null>(null);
    let selLabel = $state("");
    let parentLabel = $state("");
    let caption = $state<{ text: string; footer: string; collapsed: boolean } | null>(null);
    // At rest the agent sits on the dock's arrow icon (viewport coordinates, fixed), and
    // only goes out into the page when asked something.
    let docked = $state(false);
    let home = $state({ x: 0, y: 0, reach: 0, lift: 0 });
    // Bubbles open to the right of the cursor, or to its left near the right edge (on a
    // phone, past the middle). Then `nudge` slides them sideways so they never leave the
    // screen, however narrow it is.
    let flip = $derived(
        typeof window !== "undefined" && x - scrollXNow() > innerWidthNow() - Math.min(320, innerWidthNow() / 2),
    );
    let nudge = $state(0);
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
    const EDGE = 8;
    function fit() {
        if (!tagEl) return;
        const r = tagEl.getBoundingClientRect();
        if (!r.width) return;
        const left = r.left - nudge;
        const right = r.right - nudge;
        const vw = document.documentElement.clientWidth;
        let n = 0;
        if (right > vw - EDGE) n = vw - EDGE - right;
        if (left + n < EDGE) n = EDGE - left;
        if (Math.abs(n - nudge) > 0.5) nudge = n;
    }
    $effect(() => {
        // Everything that moves or resizes the bubble.
        void [x, y, docked, flip, caption, typed, chips, steps.length, sel];
        tick().then(fit);
    });
    let reduced = false;
    // Below `lg` the dock sits in the sticky header (CSS), and the agent speaks only when
    // asked: no greeting and no section notes over what is being read.
    let inHeader = false;
    let run = 0;
    let anim = 0;
    let moving = false;
    let busyUntil = 0;
    let selEl: Element | null = null;
    let parentEl: Element | null = null;
    const noted = new Set<string>();

    function scrollXNow() {
        return typeof window === "undefined" ? 0 : window.scrollX;
    }
    function innerWidthNow() {
        return typeof window === "undefined" ? 1440 : window.innerWidth;
    }
    const wait = (ms: number) => new Promise((r) => setTimeout(r, reduced ? 0 : ms));

    // Real pointers travel in a slight arc, speed up and ease in, and take longer to go
    // further. The body leans with its speed.
    function glide(nx: number, ny: number, opts: { ms?: number; straight?: boolean; onFrame?: () => void } = {}) {
        const id = ++anim;
        const x0 = x;
        const y0 = y;
        const dx = nx - x0;
        const dy = ny - y0;
        const dist = Math.hypot(dx, dy);
        if (reduced || dist < 1) {
            x = nx;
            y = ny;
            tilt = 0;
            opts.onFrame?.();
            return Promise.resolve();
        }
        const ms = opts.ms ?? Math.min(1300, Math.max(420, 300 + dist * 0.45));
        const bow = opts.straight ? 0 : Math.min(dist * 0.18, 130) * (dx >= 0 ? -1 : 1);
        const cx = x0 + dx / 2 + (-dy / dist) * bow;
        const cy = y0 + dy / 2 + (dx / dist) * bow;
        moving = true;
        return new Promise<void>((resolve) => {
            const t0 = performance.now();
            let lastX = x0;
            const frame = (now: number) => {
                if (id !== anim) return resolve();
                const t = Math.min(1, (now - t0) / ms);
                const e = t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2;
                const u = 1 - e;
                x = u * u * x0 + 2 * u * e * cx + e * e * nx;
                y = u * u * y0 + 2 * u * e * cy + e * e * ny;
                tilt = Math.max(-12, Math.min(12, (x - lastX) * 0.8));
                lastX = x;
                opts.onFrame?.();
                if (t < 1) requestAnimationFrame(frame);
                else {
                    tilt = 0;
                    moving = false;
                    resolve();
                }
            };
            requestAnimationFrame(frame);
        });
    }

    async function click() {
        clicking = true;
        await wait(260);
        clicking = false;
    }

    let typer: ReturnType<typeof setInterval> | undefined;
    function say(text: string) {
        message = text;
        clearInterval(typer);
        if (reduced) {
            typed = text;
            return;
        }
        typed = "";
        let i = 0;
        typer = setInterval(() => {
            i += 2;
            typed = text.slice(0, i);
            if (i >= text.length) clearInterval(typer);
        }, 16);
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

    // Long smooth scrolls outlast any fixed delay, and a mid-scroll measurement lands the
    // selection on the wrong card, so wait until the scroll position stops changing.
    function scrollSettled() {
        return new Promise<void>((resolve) => {
            let last = -1;
            let still = 0;
            const started = performance.now();
            const tick = () => {
                still = scrollY === last ? still + 1 : 0;
                last = scrollY;
                if (still >= 3 || performance.now() - started > 2000) resolve();
                else requestAnimationFrame(tick);
            };
            requestAnimationFrame(tick);
        });
    }

    // What covers the top and bottom of the screen: the sticky header on phones, and the
    // floating dock on wide screens (on phones it is in the header). The selection label sits ~28px above its box, so that needs room too.
    function insets() {
        const header = document.querySelector("header.sticky");
        const top = header && getComputedStyle(header).display !== "none" ? header.getBoundingClientRect().bottom : 0;
        const dock = document.querySelector(".agent-launch")?.getBoundingClientRect();
        const atBottom = !!dock?.width && dock.top > innerHeight / 2;
        return { top: top + 32, bottom: atBottom ? dock.top - 8 : innerHeight - 8 };
    }

    // The caption hangs off the bottom edge, so tall elements scroll until that edge shows.
    async function bringIntoView(t: number, el: Element) {
        const r = el.getBoundingClientRect();
        const { top } = insets();
        const tall = r.height > innerHeight * 0.5;
        const fits = tall
            ? r.bottom > innerHeight * 0.35 && r.bottom < innerHeight * 0.62
            : r.top > Math.max(72, top) && r.bottom < innerHeight * 0.62;
        if (fits) return;
        const section = el.closest("section[id]")?.id;
        step("scroll", section ? `#${section}` : "down");
        window.scrollTo({
            top: tall
                ? r.bottom + scrollY - innerHeight * 0.55
                : r.top + scrollY - Math.max(innerHeight * 0.25, top),
            behavior: reduced ? "instant" : "smooth",
        });
        await scrollSettled();
        check(t);
    }

    function clearSelection() {
        sel = parentSel = null;
        selEl = parentEl = null;
        selLabel = parentLabel = "";
    }

    // Fly to the top-left corner, then drag the selection out to the bottom-right one.
    // Each selection carries a name label. A nested selection keeps the outer one, label
    // and all, as a dimmer parent so both stay readable; the outer one holds for a beat
    // first so the reader sees it before the agent moves in.
    async function select(t: number, el: Element, verb: string, text: string, nested = false) {
        if (nested && sel) {
            parentSel = sel;
            parentEl = selEl;
            parentLabel = selLabel;
        } else {
            clearSelection();
        }
        sel = null;
        selEl = null;
        selLabel = "";
        await bringIntoView(t, el);
        sy = scrollY;
        const pad = nested ? 5 : 8;
        let b = padded(el, pad);
        await glide(b.x, b.y);
        check(t);
        step(verb, text);
        b = padded(el, pad);
        const ox = b.x;
        const oy = b.y;
        sel = { x: ox, y: oy, w: 0, h: 0 };
        await glide(b.x + b.w, b.y + b.h, {
            straight: true,
            ms: Math.min(800, Math.max(380, 300 + Math.hypot(b.w, b.h) * 0.3)),
            onFrame: () => (sel = { x: ox, y: oy, w: Math.max(0, x - ox), h: Math.max(0, y - oy) }),
        });
        check(t);
        selEl = el;
        selLabel = text;
        resync();
        await wait(nested ? 300 : 1000);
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

    // The dock's arrow icon, where the agent rests; `reach` is how far the dock extends to
    // the right of it, so bubbles line up with the dock's right edge.
    function homePoint() {
        const icon = document.querySelector(".agent-launch svg")?.getBoundingClientRect();
        const launch = document.querySelector(".agent-launch")?.getBoundingClientRect();
        if (!icon || !launch) return { x: innerWidth - 120, y: innerHeight - 40, reach: 100, lift: 20 };
        const x = icon.left + 1.5;
        const y = icon.top + 1;
        return { x, y, reach: launch.right - x, lift: y - launch.top };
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
        await glide(h.x + scrollX, h.y + scrollY, { ms: 750 });
        if (t !== run || caption || sel || off) return;
        dock();
    }

    async function answer(q: Question) {
        const t = ++run;
        const started = performance.now();
        menuOpen = false;
        chips = false;
        caption = null;
        message = typed = "";
        steps = [];
        clearSelection();
        busyUntil = Date.now() + 15000;
        undock();
        shown = true;
        try {
            const text = await q.run(t);
            check(t);
            if (!text) return;
            const n = steps.length;
            const secs = ((performance.now() - started) / 1000).toFixed(1);
            steps = [];
            caption = { text, footer: `${n} ${n === 1 ? "step" : "steps"} · ${secs}s`, collapsed: false };
            say(text);
            busyUntil = Date.now() + 7000;
            void keepAnswerInView(t);
        } catch (e) {
            if (e !== cancelled) throw e;
        }
    }

    // The answer hangs below the cursor. Once it has finished typing (its full height),
    // scroll just enough that it clears the dock, without pushing the label under the header.
    async function keepAnswerInView(t: number) {
        const until = Date.now() + 6000;
        while (typed !== message && Date.now() < until) await wait(120);
        await tick();
        if (t !== run || !tagEl) return;
        const box = tagEl.getBoundingClientRect();
        const { bottom } = insets();
        const overflow = box.bottom - bottom;
        if (overflow > 0) window.scrollBy({ top: overflow, behavior: reduced ? "instant" : "smooth" });
    }

    // An answer stays until the reader closes it, collapses it, presses Esc or asks again,
    // so there is time to read it and the selection it points at.
    function dismiss() {
        caption = null;
        message = typed = "";
        clearSelection();
        steps = [];
        run++;
        goHome();
    }
    // The button that was pressed disappears, so focus moves to its counterpart (or the
    // dock) instead of falling back to the top of the page.
    async function moveFocus(selector: string) {
        await tick();
        document.querySelector<HTMLElement>(selector)?.focus({ preventScroll: true });
    }
    function collapse(collapsed: boolean) {
        if (!caption) return;
        caption = { ...caption, collapsed };
        moveFocus(collapsed ? ".agent-pill" : ".agent-caption .agent-icon");
    }
    // Open the outside-assistant dialog. Focus moves to the dock button first: the item that
    // was pressed disappears, and the dialog hands focus back to whatever had it.
    function handOff() {
        menuOpen = false;
        document.querySelector<HTMLElement>(".agent-launch")?.focus();
        onAskAi?.();
    }
    function close() {
        const hadFocus = document.activeElement?.closest(".agent-caption, .agent-pill, .agent-card");
        if (caption) dismiss();
        else closeGreeting();
        if (hadFocus) moveFocus(".agent-launch");
    }
    function closeGreeting() {
        chips = false;
        busyUntil = 0;
        message = typed = "";
    }

    function hide() {
        run++;
        undock();
        off = true;
        menuOpen = false;
        caption = null;
        steps = [];
        clearSelection();
        localStorage.setItem("agent-guide", "off");
        glide(scrollX + innerWidth + 60, y, { ms: 700 });
    }

    async function bringBack() {
        off = false;
        localStorage.removeItem("agent-guide");
        await enter();
    }

    // Fly in from the right and land on the dock, then greet from there: the greeting is a
    // bubble over the dock, not a card over the content. In the header (phones) it lands
    // without a word.
    async function enter() {
        const t = ++run;
        const h = homePoint();
        if (!shown) {
            x = scrollX + innerWidth + 40;
            y = scrollY + h.y - 160;
        }
        undock();
        shown = true;
        await wait(60);
        await glide(h.x + scrollX, h.y + scrollY, { ms: 1000 });
        if (t !== run) return;
        dock();
        if (inHeader) return;
        say(fill(content.greeting));
        chips = true;
        busyUntil = Date.now() + 10000;
        setTimeout(() => {
            if (t === run && chips) {
                chips = false;
                message = typed = "";
            }
        }, 10000);
    }

    onMount(() => {
        reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
        off = localStorage.getItem("agent-guide") === "off";
        const narrow = matchMedia("(max-width: 63.99rem)");
        inHeader = narrow.matches;
        const onNarrow = () => {
            inHeader = narrow.matches;
            if (docked) home = homePoint();
        };
        narrow.addEventListener("change", onNarrow);
        let entryTimer: ReturnType<typeof setTimeout> | undefined;
        if (!off) entryTimer = setTimeout(enter, reduced ? 0 : 900);

        let frame = 0;
        const onScroll = () => {
            if (sel || parentSel) sy = scrollY;
            if (frame || !selEl) return;
            frame = requestAnimationFrame(() => {
                frame = 0;
                resync();
            });
        };

        // One short note the first time each section is reached, said from the dock: the
        // agent doesn't move into what is being read unless asked.
        const io = new IntersectionObserver(
            (entries) => {
                for (const entry of entries) {
                    const id = entry.target.id;
                    if (!entry.isIntersecting || noted.has(id) || off || !docked || inHeader) continue;
                    if (chips || caption || menuOpen || Date.now() < busyUntil) continue;
                    noted.add(id);
                    const t = run;
                    say(sectionNotes[id]);
                    busyUntil = Date.now() + 4500;
                    setTimeout(() => {
                        if (t === run && docked && !chips) message = typed = "";
                    }, 4500);
                }
            },
            { rootMargin: "-35% 0px -45% 0px" },
        );
        for (const id of Object.keys(sectionNotes)) {
            const el = document.getElementById(id);
            if (el) io.observe(el);
        }

        const onKey = (e: KeyboardEvent) => {
            if (e.key !== "Escape") return;
            if (caption || chips || typed) close();
            else menuOpen = false;
        };

        // A tap anywhere outside the dock closes its menu, like any dropdown.
        const onDown = (e: PointerEvent) => {
            if (menuOpen && !(e.target as Element | null)?.closest(".agent-dock")) menuOpen = false;
        };

        addEventListener("keydown", onKey);
        addEventListener("pointerdown", onDown);
        addEventListener("scroll", onScroll, { passive: true });
        addEventListener("resize", onScroll, { passive: true });
        const measureHeader = () => {
            const header = document.querySelector("header.sticky");
            headerBottom = header && getComputedStyle(header).display !== "none" ? header.getBoundingClientRect().bottom : 0;
        };
        measureHeader();
        const onResize = () => {
            if (docked) home = homePoint();
            measureHeader();
            fit();
        };
        addEventListener("resize", onResize, { passive: true });
        return () => {
            clearTimeout(entryTimer);
            clearInterval(typer);
            cancelAnimationFrame(frame);
            anim++;
            io.disconnect();
            narrow.removeEventListener("change", onNarrow);
            removeEventListener("keydown", onKey);
            removeEventListener("pointerdown", onDown);
            removeEventListener("scroll", onScroll);
            removeEventListener("resize", onScroll);
            removeEventListener("resize", onResize);
        };
    });
</script>

<!-- The arrow, steps and captions are decoration (words are announced from the live region
     below); only the question chips and the answer controls are interactive. -->
<aside aria-label={`${name}'s agent`}>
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
        class:flip={flip || docked}
        style:transform={docked ? `translate(${home.x}px, ${home.y}px)` : `translate(${x}px, ${y}px)`}
        style:--reach={`${home.reach}px`}
        style:--lift={`${home.lift}px`}
    >
        <div class="agent-body" class:clicking style:rotate={`${tilt}deg`}>
            <span class="agent-click"></span>
            <svg class="agent-arrow" aria-hidden="true" viewBox="0 0 20 24" width="20" height="24">
                <path d="M2.5 1.8v17.4l4.7-4.4 3.3 7.4 3.1-1.4-3.3-7.2h6.4z" />
            </svg>
            <div class="agent-tag" bind:this={tagEl} style:translate={nudge ? `${nudge}px 0` : undefined}>
                <span class="agent-name" aria-hidden="true">{name}'s agent</span>
                {#if caption && !off}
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
                            <p aria-hidden="true">{typed}</p>
                            <div class="agent-caption-foot">
                                <span class="agent-ran" aria-hidden="true">{caption.footer}</span>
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
                {:else if steps.length && !off}
                    <ol class="agent-steps" aria-hidden="true">
                        {#each steps.slice(-3) as s, i (s)}
                            <li class:current={i === Math.min(steps.length, 3) - 1}>
                                <span class="verb">{s.verb}</span>
                                {s.text}
                            </li>
                        {/each}
                    </ol>
                {:else if (typed || chips) && !off}
                    <div class="agent-card" class:closable={chips}>
                        {#if chips}
                            <button
                                type="button"
                                class="agent-icon agent-card-close"
                                aria-label="Close the greeting"
                                onclick={close}
                            >
                                <svg viewBox="0 0 16 16" aria-hidden="true"><path d="M4.5 4.5l7 7M11.5 4.5l-7 7" /></svg>
                            </button>
                        {/if}
                        {#if typed}
                            <p class="agent-say" aria-hidden="true">{typed}</p>
                        {/if}
                        {#if chips}
                            <div class="agent-chips" role="group" aria-label="Ask the site's agent">
                                {#each questions as q}
                                    <button type="button" onclick={() => answer(q)}>{q.ask}</button>
                                {/each}
                            </div>
                        {/if}
                    </div>
                {/if}
            </div>
        </div>
    </div>
</div>

<p class="sr-only" aria-live="polite">{message}</p>

<div class="agent-dock">
    {#if menuOpen}
        <div class="agent-menu" id="agent-menu" role="group" aria-label="Ask the site's agent">
            {#each questions as q}
                <button type="button" onclick={() => (off ? bringBack().then(() => answer(q)) : answer(q))}
                    >{q.ask}</button
                >
            {/each}
            {#if onAskAi}
                <button type="button" class="handoff" aria-haspopup="dialog" onclick={handOff}
                    >Ask Claude or ChatGPT about {name}</button
                >
            {/if}
            {#if !off}
                <button type="button" class="quiet" onclick={hide}>Hide the agent</button>
            {/if}
        </div>
    {/if}
    <button
        type="button"
        class="agent-launch"
        aria-expanded={menuOpen}
        aria-controls="agent-menu"
        onclick={() => {
            menuOpen = !menuOpen;
            if (menuOpen) closeGreeting();
        }}
    >
        <svg viewBox="0 0 20 24" width="12" height="14" aria-hidden="true">
            <path d="M2.5 1.8v17.4l4.7-4.4 3.3 7.4 3.1-1.4-3.3-7.2h6.4z" />
        </svg>
        Ask the agent
    </button>
</div>
</aside>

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
        transition:
            rotate 260ms cubic-bezier(0.3, 1.5, 0.5, 1),
            scale 120ms;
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
    /* At rest on the dock: the arrow and name melt into the dock's own arrow icon, and
       bubbles open upward, right-aligned with the dock. */
    .agent.docked {
        position: fixed;
    }
    .agent-arrow,
    .agent-name {
        transition: opacity 220ms;
    }
    .agent.docked .agent-arrow {
        opacity: 0;
    }
    .agent.docked .agent-name {
        display: none;
    }
    /* Positioned from the cursor body (the 20×24 arrow box): the bubble's bottom sits
       0.5rem above the dock, its right edge on the dock's right edge. */
    .agent.docked .agent-tag {
        top: auto;
        bottom: calc(100% + var(--lift) + 0.5rem);
        right: calc(100% - var(--reach));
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
    .agent-name {
        display: inline-block;
        padding: 0.15rem 0.5rem;
        border-radius: 0.375rem;
        background: var(--accent);
        color: #06141b;
        font-size: 0.75rem;
        font-weight: 650;
        white-space: nowrap;
    }
    .agent-say {
        margin: 0;
    }
    .agent-card,
    .agent-caption {
        width: max-content;
        max-width: min(16rem, calc(100vw - 3rem));
        padding: 0.6rem 0.75rem;
        border: 1px solid var(--color-ink-9);
        text-align: left;
        background: color-mix(in oklab, var(--color-ink-3) 92%, transparent);
        backdrop-filter: blur(8px);
        color: var(--color-ink-16);
        font-size: 0.8125rem;
        line-height: 1.45;
        box-shadow: 0 10px 28px -12px rgb(0 0 0 / 0.6);
    }
    .agent-card {
        margin-top: 0.35rem;
        pointer-events: auto;
        border-radius: 0.15rem 0.6rem 0.6rem 0.6rem;
    }
    .flip .agent-caption,
    .flip .agent-pill {
        margin-left: auto;
    }
    .flip .agent-card {
        margin-left: auto;
        border-radius: 0.6rem 0.15rem 0.6rem 0.6rem;
    }

    /* The agent's working steps, like a run log: newest at the bottom, older ones fade. */
    .agent-steps {
        display: grid;
        justify-items: start;
        gap: 2px;
        margin: 0.3rem 0 0;
        padding: 0;
        list-style: none;
        font-family: ui-monospace, "SF Mono", "Cascadia Code", Menlo, monospace;
        font-size: 0.6875rem;
        line-height: 1.3;
    }
    .flip .agent-steps {
        justify-items: end;
    }
    .agent-steps li {
        max-width: 17rem;
        padding: 0.2rem 0.45rem;
        border-radius: 0.3rem;
        border: 1px solid var(--color-ink-9);
        background: var(--color-ink-3);
        color: var(--color-ink-13);
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
        animation: step-in 220ms cubic-bezier(0.22, 1, 0.36, 1) both;
    }
    .agent-steps li.current {
        color: var(--color-ink-17);
    }
    .agent-steps .verb {
        color: var(--accent);
        margin-right: 0.35rem;
    }
    .agent-steps li:not(.current) .verb {
        color: var(--color-ink-12);
    }

    /* The answer hangs under the cursor's name, like the greeting. */
    .agent-caption {
        margin-top: 0.35rem;
        max-width: min(18rem, calc(100vw - 3rem));
        border-left: 2px solid var(--accent);
        border-radius: 0.2rem 0.6rem 0.6rem 0.6rem;
        background: var(--color-ink-3);
    }
    .agent-caption > * {
        animation: chips-in 240ms cubic-bezier(0.22, 1, 0.36, 1) both;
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
    .agent-caption-foot .agent-ran {
        margin: 0 auto 0 0;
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
        color: var(--color-ink-13);
        transition:
            background-color 150ms,
            color 150ms;
    }
    .agent-icon:hover {
        background: var(--color-control-hover);
        color: var(--color-ink-17);
    }
    .agent-icon svg {
        width: 0.9rem;
        height: 0.9rem;
        fill: none;
        stroke: currentColor;
        stroke-width: 1.6;
        stroke-linecap: round;
    }
    .agent-card.closable {
        position: relative;
        padding-right: 2rem;
    }
    .agent-card-close {
        position: absolute;
        top: 0.3rem;
        right: 0.3rem;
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
        border: 1px solid var(--color-ink-9);
        border-radius: 999px;
        background: var(--color-ink-3);
        color: var(--color-ink-15);
        font-size: 0.75rem;
        font-weight: 600;
        animation: chips-in 200ms cubic-bezier(0.22, 1, 0.36, 1) both;
    }
    .agent-pill:hover {
        border-color: var(--accent-ink);
        color: var(--color-ink-17);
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
    .agent-ran {
        display: block;
        margin-top: 0.4rem;
        color: var(--color-ink-12);
        font-family: ui-monospace, "SF Mono", "Cascadia Code", Menlo, monospace;
        font-size: 0.6875rem;
    }

    .agent-chips {
        display: grid;
        gap: 1px;
        margin: 0.55rem -0.4rem -0.3rem;
        padding-top: 0.4rem;
        border-top: 1px solid var(--color-ink-9);
        animation: chips-in 300ms 250ms cubic-bezier(0.22, 1, 0.36, 1) both;
    }
    .agent-chips button {
        cursor: pointer;
        border: 0;
        border-radius: 0.375rem;
        background: transparent;
        color: var(--color-ink-16);
        padding: 0.4rem 0.45rem;
        text-align: left;
        font-size: 0.8125rem;
        font-weight: 550;
        transition: background-color 150ms;
    }
    .agent-chips button:hover {
        background: var(--color-control-hover);
    }
    .agent-menu button {
        cursor: pointer;
        border: 1px solid var(--color-ink-9);
        border-radius: 999px;
        background: var(--color-control);
        color: var(--color-ink-16);
        padding: 0.35rem 0.7rem;
        font-size: 0.8125rem;
        font-weight: 550;
        transition:
            background-color 150ms,
            border-color 150ms;
    }
    .agent-menu button:hover {
        border-color: var(--accent-ink);
        background: var(--color-control-hover);
    }
    .agent-icon:focus-visible,
    .agent-pill:focus-visible,
    .agent-chips button:focus-visible,
    .agent-menu button:focus-visible,
    .agent-launch:focus-visible {
        outline: 2px solid var(--accent-ink);
        outline-offset: 2px;
    }

    .agent-marquee {
        position: absolute;
        top: 0;
        left: 0;
        border: 1.5px solid var(--accent);
        border-radius: 0.6rem;
        background: color-mix(in oklab, var(--accent) 6%, transparent);
    }
    /* The selection's name, on its top-left corner like a layer name in a design tool. */
    .sel-label {
        position: absolute;
        bottom: calc(100% + 6px);
        left: -1.5px;
        max-width: min(22rem, 100%);
        overflow: hidden;
        padding: 0.1rem 0.45rem;
        border-radius: 0.3rem;
        background: var(--accent);
        color: #06141b;
        font-size: 0.75rem;
        font-weight: 650;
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
        background: var(--color-ink-3);
        color: var(--color-ink-15);
        box-shadow: inset 0 0 0 1px color-mix(in oklab, var(--accent) 45%, transparent);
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
        width: 7px;
        height: 7px;
        border: 1.5px solid var(--accent);
        background: var(--color-page);
    }
    .tl { top: -4px; left: -4px; }
    .tr { top: -4px; right: -4px; }
    .bl { bottom: -4px; left: -4px; }
    .br { bottom: -4px; right: -4px; }

    .agent-dock {
        position: fixed;
        right: 1.25rem;
        bottom: 1.25rem;
        z-index: 35;
        display: flex;
        flex-direction: column;
        align-items: flex-end;
        gap: 0.5rem;
    }
    .agent-menu {
        display: flex;
        flex-direction: column;
        align-items: flex-end;
        gap: 0.375rem;
        animation: chips-in 200ms cubic-bezier(0.22, 1, 0.36, 1) both;
    }
    /* The hand-off to an outside assistant: a different kind of answer, so it reads apart. */
    .agent-menu .handoff {
        color: var(--accent-ink);
    }
    .agent-menu .quiet {
        background: transparent;
        color: var(--color-ink-14);
    }
    .agent-launch {
        display: inline-flex;
        align-items: center;
        gap: 0.45rem;
        cursor: pointer;
        border: 1px solid var(--color-ink-9);
        border-radius: 999px;
        background: color-mix(in oklab, var(--color-ink-3) 90%, transparent);
        backdrop-filter: blur(10px);
        color: var(--color-ink-17);
        padding: 0.55rem 0.9rem;
        font-size: 0.875rem;
        font-weight: 650;
        box-shadow: 0 10px 30px -14px rgb(0 0 0 / 0.7);
    }
    .agent-launch svg {
        fill: var(--accent);
    }

    @keyframes chips-in {
        from {
            opacity: 0;
            translate: 0 6px;
        }
    }
    @keyframes step-in {
        from {
            opacity: 0;
            translate: 0 4px;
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
        .agent-chips,
        .agent-menu,
        .agent-steps li,
        .agent-caption > *,
        .agent-pill,
        .sel-label,
        .agent-click {
            animation: none;
        }
    }
    /* Below lg the dock lives in the sticky header's right end (the header keeps a slot
       free for it), and its menu drops down under the header instead of rising. */
    @media (max-width: 63.99rem) {
        .agent-dock {
            top: 1rem;
            right: 1rem;
            bottom: auto;
            z-index: 45;
            flex-direction: column-reverse;
        }
        /* In the header it is one of the site's own controls: the theme button's height
           and corners, medium weight, no float shadow. The blue cursor stays its mark. */
        .agent-launch {
            height: 2rem;
            padding: 0 0.7rem;
            border-radius: 0.375rem;
            border-color: var(--color-ink-9);
            background: transparent;
            box-shadow: none;
            backdrop-filter: none;
            font-weight: 550;
        }
        .agent-launch:hover,
        .agent-launch[aria-expanded="true"] {
            background: var(--color-control);
        }
        .agent-launch svg {
            fill: var(--accent-ink);
        }
        /* One solid dropdown panel, not a column of floating pills over the page. */
        .agent-dock .agent-menu {
            margin-top: 0.75rem;
            align-items: stretch;
            gap: 0.125rem;
            width: min(18rem, calc(100vw - 2rem));
            padding: 0.375rem;
            border: 1px solid var(--color-ink-9);
            border-radius: 0.75rem;
            background: var(--color-ink-2);
            box-shadow: 0 18px 40px -18px rgb(0 0 0 / 0.75);
        }
        .agent-dock .agent-menu button {
            border: 0;
            border-radius: 0.5rem;
            background: transparent;
            padding: 0.6rem 0.7rem;
            text-align: left;
        }
        .agent-dock .agent-menu button:hover {
            background: var(--color-control-hover);
        }
        .agent-dock .agent-menu .quiet {
            margin-top: 0.25rem;
            border-top: 1px solid var(--color-ink-9);
            border-radius: 0 0 0.5rem 0.5rem;
        }
    }
</style>
