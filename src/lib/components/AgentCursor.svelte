<script lang="ts">
    import { onMount } from "svelte";

    // A second, multiplayer-style cursor: the site's agent. It shares the page with the
    // reader, answers a few fixed questions by flying to the answer and selecting it,
    // and comments once per section. Every answer is fixed text about content on the page.

    let { openToWorkText }: { openToWorkText?: string } = $props();

    type Question = { id: string; ask: string; say: string; find: () => Element | null };

    const byHeading = (scope: string, name: string) => {
        const heading = [...document.querySelectorAll(`${scope} h3`)].find((h) =>
            h.textContent?.includes(name),
        );
        return heading?.closest("article, [class*='rounded-lg']") ?? heading ?? null;
    };

    const questions: Question[] = [
        {
            id: "biggest",
            ask: "Biggest thing he's shipped?",
            say: "Agentic authoring for LX Design Studio. He took it from idea to a beta with 20+ enterprise customers.",
            find: () => document.querySelector("#work .grid > article"),
        },
        {
            id: "scale",
            ask: "Anything at scale?",
            say: "The Vibe Learning engine on Codecademy, used by 10M+ learners.",
            find: () => document.querySelectorAll("#work article")[1] ?? null,
        },
        {
            id: "oss",
            ask: "Open source?",
            say: "Rehype Code Group is his most used plugin. More public builds sit around it.",
            find: () => byHeading("#projects", "Rehype Code Group"),
        },
        {
            id: "contact",
            ask: "How do I reach him?",
            get say() {
                return `Email is quickest. ${openToWorkText ?? ""}`.trim();
            },
            find: () =>
                [...document.querySelectorAll('a[href^="mailto:"]')].find(
                    (a) => a.getClientRects().length > 0,
                ) ?? null,
        },
    ];

    const sectionNotes: Record<string, string> = {
        experience: "Newest role first. Open a role for the details.",
        projects: "The things he builds in public.",
        blog: "He writes about what he learns shipping agents.",
    };

    // Cursor tip in page coordinates, so it scrolls with the content it points at.
    let x = $state(0);
    let y = $state(0);
    let tilt = $state(0);
    let travel = $state(0);
    let shown = $state(false);
    let message = $state("");
    let typed = $state("");
    let chips = $state(false);
    let menuOpen = $state(false);
    let off = $state(false);
    let marquee = $state<{ x: number; y: number; w: number; h: number } | null>(null);
    let flip = $derived(typeof window !== "undefined" && x - scrollXNow() > innerWidthNow() - 320);

    let reduced = false;
    let run = 0;
    let busyUntil = 0;
    let lastDodge = 0;
    const noted = new Set<string>();

    function scrollXNow() {
        return typeof window === "undefined" ? 0 : window.scrollX;
    }
    function innerWidthNow() {
        return typeof window === "undefined" ? 1440 : window.innerWidth;
    }
    const wait = (ms: number) => new Promise((r) => setTimeout(r, reduced ? 0 : ms));

    async function glide(nx: number, ny: number, ms = 900) {
        const dx = nx - x;
        travel = reduced ? 0 : ms;
        tilt = reduced ? 0 : Math.max(-14, Math.min(14, dx / 45));
        x = nx;
        y = ny;
        await wait(ms * 0.6);
        tilt = 0;
        await wait(ms * 0.4);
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

    // The caption hangs off the bottom edge, so tall elements scroll until that edge shows.
    async function bringIntoView(el: Element) {
        const r = el.getBoundingClientRect();
        const tall = r.height > innerHeight * 0.5;
        const fits = tall
            ? r.bottom > innerHeight * 0.35 && r.bottom < innerHeight * 0.7
            : r.top > 72 && r.bottom < innerHeight * 0.7;
        if (fits) return;
        window.scrollTo({
            top: tall ? r.bottom + scrollY - innerHeight * 0.62 : r.top + scrollY - innerHeight * 0.28,
            behavior: reduced ? "instant" : "smooth",
        });
        await scrollSettled();
    }

    // Long smooth scrolls outlast any fixed delay, and a mid-scroll measurement lands the
    // selection on the wrong card, so wait until the scroll position stops changing.
    function scrollSettled() {
        return new Promise<void>((resolve) => {
            let last = -1;
            let still = 0;
            const started = performance.now();
            const check = () => {
                still = scrollY === last ? still + 1 : 0;
                last = scrollY;
                if (still >= 3 || performance.now() - started > 2000) resolve();
                else requestAnimationFrame(check);
            };
            requestAnimationFrame(check);
        });
    }

    // Page coordinates of an element, measured now.
    function pageBox(el: Element) {
        const r = el.getBoundingClientRect();
        return { left: r.left + scrollX, top: r.top + scrollY, right: r.right + scrollX, bottom: r.bottom + scrollY };
    }

    async function answer(q: Question) {
        const token = ++run;
        menuOpen = false;
        chips = false;
        marquee = null;
        const el = q.find();
        if (!el) return;
        busyUntil = Date.now() + 6000;
        shown = true;
        await bringIntoView(el);
        if (token !== run) return;
        const pad = 8;
        let b = pageBox(el);
        await glide(b.right + pad - 3, b.bottom + pad - 3);
        if (token !== run) return;
        // Measure again on arrival, in case anything moved while the cursor travelled.
        b = pageBox(el);
        x = b.right + pad - 3;
        y = b.bottom + pad - 3;
        marquee = {
            x: b.left - pad,
            y: b.top - pad,
            w: b.right - b.left + pad * 2,
            h: b.bottom - b.top + pad * 2,
        };
        say(q.say);
        await wait(4200);
        if (token === run) marquee = null;
    }

    function hide() {
        run++;
        off = true;
        menuOpen = false;
        marquee = null;
        localStorage.setItem("agent-guide", "off");
        glide(scrollX + innerWidth + 60, y, 700);
    }

    async function bringBack() {
        off = false;
        localStorage.removeItem("agent-guide");
        await enter();
    }

    async function enter() {
        const token = ++run;
        x = scrollX + innerWidth + 40;
        y = scrollY + innerHeight * 0.3;
        travel = 0;
        shown = true;
        await wait(60);
        const target = [document.querySelector("#work h2"), document.querySelector("#intro-title")].find(
            (el) => {
                const r = el?.getBoundingClientRect();
                return r && r.width > 0 && r.top >= 0 && r.bottom <= innerHeight;
            },
        );
        const r = target?.getBoundingClientRect();
        // Phones have no spare column, so the greeting waits in the lower half, by the dock.
        const narrow = innerWidth < 640;
        await glide(
            narrow ? scrollX + innerWidth - 28 : r ? r.right + scrollX - 24 : scrollX + innerWidth * 0.6,
            narrow ? scrollY + innerHeight * 0.5 : r ? r.bottom + scrollY + 10 : scrollY + innerHeight * 0.4,
            1100,
        );
        if (token !== run) return;
        say("Hi, I'm Sohab's agent. Ask me where anything is.");
        chips = true;
        busyUntil = Date.now() + 10000;
        setTimeout(() => {
            if (token === run && chips) {
                chips = false;
                message = typed = "";
            }
        }, 10000);
    }

    onMount(() => {
        reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
        off = localStorage.getItem("agent-guide") === "off";
        let entryTimer: ReturnType<typeof setTimeout> | undefined;
        if (!off) entryTimer = setTimeout(enter, reduced ? 0 : 900);

        // Step aside when the reader's pointer comes close, with a word now and then.
        const onPointer = (e: PointerEvent) => {
            if (off || reduced || e.pointerType !== "mouse" || chips || marquee) return;
            const dx = x - e.pageX;
            const dy = y - e.pageY;
            const d = Math.hypot(dx, dy);
            if (d > 70 || Date.now() - lastDodge < 900) return;
            lastDodge = Date.now();
            const k = 95 / Math.max(d, 1);
            glide(x + dx * k, y + dy * k, 450);
            if (!message || Date.now() > busyUntil) {
                say(["Oh, hi.", "After you.", "Don't mind me."][Math.floor(Math.random() * 3)]);
                busyUntil = Date.now() + 2500;
                setTimeout(() => {
                    if (Date.now() >= busyUntil) message = typed = "";
                }, 2600);
            }
        };

        // One short note the first time each section is reached.
        const io = new IntersectionObserver(
            (entries) => {
                for (const entry of entries) {
                    const id = entry.target.id;
                    if (!entry.isIntersecting || noted.has(id) || off || Date.now() < busyUntil) continue;
                    noted.add(id);
                    const heading = entry.target.querySelector("h2, p");
                    const r = heading?.getBoundingClientRect();
                    if (!r) continue;
                    const token = ++run;
                    chips = false;
                    busyUntil = Date.now() + 3500;
                    glide(r.left + scrollX + Math.min(r.width, 260), r.bottom + scrollY + 8, 800).then(() => {
                        if (token === run) say(sectionNotes[id]);
                    });
                }
            },
            { rootMargin: "-35% 0px -45% 0px" },
        );
        for (const id of Object.keys(sectionNotes)) {
            const el = document.getElementById(id);
            if (el) io.observe(el);
        }

        addEventListener("pointermove", onPointer, { passive: true });
        return () => {
            clearTimeout(entryTimer);
            clearInterval(typer);
            io.disconnect();
            removeEventListener("pointermove", onPointer);
        };
    });
</script>

<!-- The arrow and bubble are decoration (words are announced from the live region below);
     only the question chips are interactive. -->
<div class="agent-layer">
    {#if marquee}
        <div
            class="agent-marquee"
            style:transform={`translate(${marquee.x}px, ${marquee.y}px)`}
            style:width={`${marquee.w}px`}
            style:height={`${marquee.h}px`}
        >
            <span class="corner tl"></span><span class="corner tr"></span>
            <span class="corner bl"></span><span class="corner br"></span>
        </div>
    {/if}

    <div
        class="agent"
        class:shown
        class:flip
        style:transform={`translate(${x}px, ${y}px)`}
        style:--travel={`${travel}ms`}
    >
        <div class="agent-body" style:rotate={`${tilt}deg`}>
            <svg class="agent-arrow" aria-hidden="true" viewBox="0 0 20 24" width="20" height="24">
                <path d="M2.5 1.8v17.4l4.7-4.4 3.3 7.4 3.1-1.4-3.3-7.2h6.4z" />
            </svg>
            <div class="agent-tag">
                <span class="agent-name" aria-hidden="true">Sohab's agent</span>
                {#if (typed || chips) && !off}
                    <div class="agent-card">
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
        onclick={() => (menuOpen = !menuOpen)}
    >
        <svg viewBox="0 0 20 24" width="12" height="14" aria-hidden="true">
            <path d="M2.5 1.8v17.4l4.7-4.4 3.3 7.4 3.1-1.4-3.3-7.2h6.4z" />
        </svg>
        Ask the agent
    </button>
</div>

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
        transition: transform var(--travel, 900ms) cubic-bezier(0.5, 0, 0.18, 1);
    }
    .agent {
        opacity: 0;
    }
    .agent.shown {
        opacity: 1;
    }
    .agent-body {
        transform-origin: 3px 2px;
        transition: rotate 320ms cubic-bezier(0.3, 1.5, 0.5, 1);
    }
    .agent-arrow {
        display: block;
        fill: var(--accent);
        stroke: #0b1a22;
        stroke-width: 1.3;
        stroke-linejoin: round;
        filter: drop-shadow(0 2px 3px rgb(0 0 0 / 0.45));
    }
    .agent-tag {
        position: absolute;
        top: 20px;
        left: 14px;
        width: max-content;
        max-width: 17rem;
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
    .agent-card {
        margin-top: 0.35rem;
        width: max-content;
        max-width: min(16rem, calc(100vw - 3rem));
        padding: 0.6rem 0.75rem;
        border: 1px solid var(--color-ink-9);
        text-align: left;
        pointer-events: auto;
        border-radius: 0.15rem 0.6rem 0.6rem 0.6rem;
        background: color-mix(in oklab, var(--color-ink-3) 92%, transparent);
        backdrop-filter: blur(8px);
        color: var(--color-ink-16);
        font-size: 0.8125rem;
        line-height: 1.45;
        box-shadow: 0 10px 28px -12px rgb(0 0 0 / 0.6);
    }

    .flip .agent-card {
        margin-left: auto;
        border-radius: 0.6rem 0.15rem 0.6rem 0.6rem;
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
        animation: marquee-in 260ms cubic-bezier(0.22, 1, 0.36, 1) both;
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
    @keyframes marquee-in {
        from {
            opacity: 0;
            scale: 0.97;
        }
    }
    @media (prefers-reduced-motion: reduce) {
        .agent,
        .agent-chips,
        .agent-body {
            transition: none;
        }
        .agent-chips,
        .agent-menu,
        .agent-marquee {
            animation: none;
        }
    }
</style>
