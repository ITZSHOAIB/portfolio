<script lang="ts">
    import { onMount } from "svelte";
    import { layOut, type Tile } from "$lib/content/board";
    import { parseCard, type Card } from "$lib/content/connections";
    import { inspecting } from "$lib/inspect.svelte";

    // The whole page as one board. The sections themselves shrink and fly into place, so
    // what is on the board is the live page. They keep their place in the document and only
    // transforms change, which the browser animates off the main thread. The camera moves as
    // one: every section is placed relative to the one being read, at the start and the end.
    let {
        sections,
        percent = $bindable(100),
        out = $bindable(false),
        onLeavePage,
    }: {
        sections: { id: string; label: string; count?: number }[];
        percent?: number;
        out?: boolean;
        /** Called as the page zooms out, to put away what belongs to the page. */
        onLeavePage?: () => void;
    } = $props();

    type Piece = {
        id: string;
        label: string;
        count?: number;
        el: HTMLElement;
        offset: number;
        // Its place in the document, and on the board (window coordinates).
        page: { x: number; y: number; w: number; h: number };
        tile: Tile;
    };
    type CardBox = { id: string; card: Card | null; name: string; x: number; y: number; w: number; h: number };

    // Room between a section's content and its frame, in page pixels.
    const PAD = 40;
    const MS = 680;
    const EASE = "cubic-bezier(0.6, 0, 0.12, 1)";

    let phase = $state<"page" | "out" | "board" | "in">("page");
    let pieces = $state.raw<Piece[]>([]);
    let cards = $state.raw<CardBox[]>([]);
    let hovered = $state.raw<CardBox | null>(null);
    let scale = 1;
    let from = { scroll: 0, id: "" };
    let leaveNext = false;
    let running: Animation[] = [];
    let width = 0;

    const reduced = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
    const barBottom = () =>
        Math.max(0, ...[...document.querySelectorAll("[data-page-bar]")].map((el) => el.getBoundingClientRect()).filter((r) => r.height).map((r) => r.bottom));
    const place = (p: Piece, x: number, y: number, k: number, scroll: number) =>
        `translate(${x - p.page.x}px, ${y - (p.page.y - scroll)}px) scale(${k})`;
    const onScreen = (p: Piece, scroll: number) => p.page.y - scroll < innerHeight && p.page.y + p.page.h - scroll > barBottom();

    let unready: ReturnType<typeof setTimeout> | undefined;
    const promote = (on: boolean) => {
        clearTimeout(unready);
        for (const { id } of sections) document.getElementById(id)?.style.setProperty("will-change", on ? "transform" : "");
    };
    const nextFrame = () => new Promise(requestAnimationFrame);

    /** The button is about to be pressed: load the pictures further down, which otherwise wait
     * until they are near, and have the browser draw each section on its own layer, so the
     * zoom starts without a hitch. */
    export function prepare() {
        if (phase !== "page") return;
        promote(true);
        unready = setTimeout(() => phase === "page" && promote(false), 4000);
        for (const { id } of sections) {
            for (const img of document.querySelectorAll<HTMLImageElement>(`#${id} img[loading="lazy"]`)) img.loading = "eager";
        }
    }

    function measure() {
        const canvas = document.querySelector<HTMLElement>(".canvas")!.getBoundingClientRect();
        const small = innerWidth < 640;
        const edge = small ? 10 : 28;
        const top = barBottom() + (small ? 6 : 14);
        const measured = sections.flatMap((s) => {
            const el = document.getElementById(s.id);
            if (!el) return [];
            const r = el.getBoundingClientRect();
            return [{ ...s, el, offset: el.offsetTop, page: { x: r.left + scrollX, y: r.top + scrollY, w: r.width, h: r.height } }];
        });
        const pad = small ? 14 : PAD;
        const { scale: k, tiles } = layOut(
            measured.map((m) => ({ w: m.page.w + pad * 2, h: m.page.h })),
            { w: canvas.width - edge * 2, h: innerHeight - top - edge },
            { gap: small ? 8 : 24, label: 28, max: 0.62 },
        );
        scale = k;
        pieces = measured.map((m, i) => ({ ...m, tile: { ...tiles[i], x: tiles[i].x + canvas.left + edge, y: tiles[i].y + top } }));
        cards = pieces.flatMap((p) =>
            [...p.el.querySelectorAll<HTMLElement>("[data-card]")].map((el) => {
                const r = el.getBoundingClientRect();
                const id = el.dataset.card!;
                return {
                    id,
                    card: parseCard(id),
                    name: el.querySelector("h3")?.textContent?.replace(/\s+/g, " ").trim() ?? "",
                    x: p.tile.x + (pad + r.left - p.page.x) * k,
                    y: p.tile.y + (r.top + scrollY - p.page.y) * k,
                    w: r.width * k,
                    h: r.height * k,
                };
            }),
        );
        for (const p of pieces) {
            p.el.style.setProperty("--board-pad", `${-pad}px`);
        }
        padding = pad;
    }
    let padding = PAD;
    const onBoard = (p: Piece, scroll: number) => place(p, p.tile.x + padding * scale, p.tile.y, scale, scroll);
    // Where the camera puts `p` at full size when `focus` is in its place on the page.
    const around = (p: Piece, focus: Piece, scroll: number) =>
        place(p, focus.page.x + (p.tile.x - focus.tile.x) / scale, focus.page.y - scroll + (p.tile.y - focus.tile.y) / scale, 1, scroll);

    // Something above may have changed height meanwhile; transforms don't affect offsetTop.
    function refresh() {
        for (const p of pieces) {
            p.page.y += p.el.offsetTop - p.offset;
            p.offset = p.el.offsetTop;
        }
    }

    async function play(moves: { p: Piece; a: string; b: string; fade?: "in" | "out" }[], to: number) {
        const start = percent;
        if (reduced()) {
            percent = to;
            return;
        }
        running = moves.flatMap(({ p, a, b, fade }) => [
            p.el.animate([{ transform: a }, { transform: b }], { duration: MS, easing: EASE, fill: "both" }),
            ...(fade
                ? [
                      p.el.animate(
                          fade === "in" ? [{ opacity: 0 }, { opacity: 1, offset: 0.45 }, { opacity: 1 }] : [{ opacity: 1 }, { opacity: 1, offset: 0.35 }, { opacity: 0, offset: 0.85 }, { opacity: 0 }],
                          { duration: MS, fill: "both" },
                      ),
                  ]
                : []),
        ]);
        const clock = running[0];
        const count = () => {
            if (clock?.playState !== "running") return;
            percent = Math.round(start + (to - start) * (clock.effect?.getComputedTiming().progress ?? 0));
            requestAnimationFrame(count);
        };
        requestAnimationFrame(count);
        await Promise.all(running.map((a) => a.finished.catch(() => {})));
        percent = to;
    }
    const settle = () => {
        for (const a of running) a.cancel();
        running = [];
    };

    export async function zoomOut() {
        if (phase !== "page") return;
        prepare();
        onLeavePage?.();
        inspecting.picked = null;
        measure();
        if (!pieces.length) return;
        width = innerWidth;
        phase = "out";
        out = true;
        const scroll = scrollY;
        const focus = pieces.findLast((p) => p.page.y - scroll <= innerHeight / 3) ?? pieces[0];
        from = { scroll, id: focus.id };
        document.documentElement.classList.add("boarding");
        for (const p of pieces) p.el.inert = true;
        const moves = pieces.map((p) => {
            const seen = p === focus || onScreen(p, scroll);
            return { p, a: seen ? "translate(0px, 0px) scale(1)" : around(p, focus, scroll), b: onBoard(p, scroll), fade: seen ? undefined : ("in" as const) };
        });
        // Everything takes its starting place and is drawn there first; then it moves.
        for (const { p, a, fade } of moves) {
            p.el.style.transform = a;
            if (fade) p.el.style.opacity = "0";
        }
        if (!reduced()) {
            await nextFrame();
            await nextFrame();
        }
        for (const p of pieces) p.el.style.opacity = "";
        await play(moves, Math.round(scale * 100));
        promote(false);
        refresh();
        for (const p of pieces) p.el.style.transform = onBoard(p, scroll);
        settle();
        phase = "board";
        if (leaveNext) void back();
    }

    /** Fly into a section, with the page scrolled to `scroll` when it lands. */
    async function flyIn(id: string, scroll: number) {
        const focus = pieces.find((p) => p.id === id);
        if (phase !== "board" || !focus) return;
        refresh();
        phase = "in";
        leaveNext = false;
        hovered = null;
        inspecting.over = null;
        window.scrollTo({ top: scroll, behavior: "instant" });
        const at = scrollY;
        const moves = pieces.map((p) => {
            const seen = p === focus || onScreen(p, at);
            return { p, a: onBoard(p, at), b: seen ? "translate(0px, 0px) scale(1)" : around(p, focus, at), fade: seen ? undefined : ("out" as const) };
        });
        for (const { p, a } of moves) p.el.style.transform = a;
        document.documentElement.classList.add("landing");
        await play(moves, 100);
        reset();
    }
    function reset() {
        for (const p of pieces) {
            p.el.style.transform = p.el.style.opacity = "";
            p.el.inert = false;
        }
        settle();
        promote(false);
        document.documentElement.classList.remove("boarding", "landing");
        phase = "page";
        out = false;
        percent = 100;
        hovered = null;
        inspecting.over = null;
        // The sidebar and the hand-drawn marks look again at where things are.
        dispatchEvent(new Event("scroll"));
        dispatchEvent(new Event("resize"));
    }

    export function toggle() {
        if (phase === "page") void zoomOut();
        else back();
    }
    /** Back to where the reader was. */
    export function back() {
        if (phase === "out") leaveNext = true;
        else return flyIn(from.id, from.scroll);
    }
    /** To the top of a section. */
    export function flyTo(id: string) {
        const p = pieces.find((q) => q.id === id);
        if (p) return flyIn(id, p.page.y - barBottom() - 8);
    }
    /** To one element, well in view. */
    export function flyToElement(el: Element) {
        const p = pieces.find((q) => q.el.contains(el));
        if (phase !== "board" || !p) return;
        const r = el.getBoundingClientRect();
        const top = p.page.y + (r.top - p.tile.y) / scale;
        const h = r.height / scale;
        return flyIn(p.id, top - Math.max(barBottom() + 60, (innerHeight - h) / 2.4));
    }

    async function press(e: MouseEvent, p: Piece) {
        const card = hovered;
        // From the keyboard, or on the section's heading: its top.
        if (e.detail === 0 || !card) {
            await flyTo(p.id);
            if (e.detail === 0) {
                p.el.tabIndex = -1;
                p.el.focus({ preventScroll: true });
            }
            return;
        }
        const el = [...p.el.querySelectorAll<HTMLElement>("[data-card]")].find((c) => c.dataset.card === card.id);
        await (el ? flyToElement(el) : flyTo(p.id));
        if (card.card && innerWidth >= 1024) {
            inspecting.pointed = false;
            inspecting.picked = card.card;
        }
    }
    function hover(e: PointerEvent) {
        const at = cards.find((c) => e.clientX >= c.x && e.clientX <= c.x + c.w && e.clientY >= c.y && e.clientY <= c.y + c.h) ?? null;
        if (at === hovered) return;
        hovered = at;
        inspecting.over = at?.card ?? null;
    }

    onMount(() => {
        const onKey = (e: KeyboardEvent) => {
            if (e.key !== "Escape" || phase === "page" || document.querySelector("dialog[open]")) return;
            e.preventDefault();
            e.stopImmediatePropagation();
            void back();
        };
        const onResize = () => {
            // A phone's address bar changes only the height; a new width is a new page.
            if (phase === "page" || innerWidth === width) return;
            const { id } = from;
            reset();
            document.getElementById(id)?.scrollIntoView({ behavior: "instant" });
        };
        addEventListener("keydown", onKey, true);
        addEventListener("resize", onResize);
        return () => {
            removeEventListener("keydown", onKey, true);
            removeEventListener("resize", onResize);
            if (phase !== "page") reset();
        };
    });
</script>

{#if phase === "out" || phase === "board"}
    <div
        class="board"
        class:ready={phase === "board"}
        role="group"
        aria-label="The whole page"
        onpointerleave={() => {
            hovered = null;
            inspecting.over = null;
        }}
    >
        {#each pieces as p (p.id)}
            <button
                type="button"
                class="tile"
                style:left={`${p.tile.x}px`}
                style:top={`${p.tile.y}px`}
                style:width={`${p.tile.w}px`}
                style:height={`${p.tile.h}px`}
                onclick={(e) => press(e, p)}
                onpointermove={hover}
                onpointerdown={hover}
            >
                <span class="name"
                    >{p.label}{#if p.count}<span class="n">{p.count}</span>{/if}</span
                >
            </button>
        {/each}
        {#if hovered}
            <div class="over" style:translate={`${hovered.x}px ${hovered.y}px`} style:width={`${hovered.w}px`} style:height={`${hovered.h}px`}>
                <span>{hovered.name}</span>
            </div>
        {/if}
    </div>
{/if}

<style>
    .board {
        position: fixed;
        inset: 0;
        z-index: 30;
        pointer-events: none;
        opacity: 0;
    }
    .board.ready {
        opacity: 1;
        transition: opacity 180ms;
    }
    .tile {
        position: absolute;
        cursor: pointer;
        touch-action: manipulation;
        border-radius: 0.5rem;
        text-align: left;
        outline: 1.5px solid transparent;
        outline-offset: 0;
        transition: outline-color 140ms;
    }
    .ready .tile {
        pointer-events: auto;
    }
    .tile:hover {
        outline-color: color-mix(in oklab, var(--accent-ink) 45%, transparent);
    }
    .tile:focus-visible {
        outline: 2px solid var(--accent-ink);
    }
    .name {
        position: absolute;
        bottom: calc(100% + 0.35rem);
        left: 0.1rem;
        display: flex;
        max-width: 100%;
        align-items: baseline;
        gap: 0.5rem;
        overflow: hidden;
        color: var(--color-ink-15);
        font-size: 0.8125rem;
        font-weight: 500;
        white-space: nowrap;
    }
    .tile:hover .name {
        color: var(--accent-ink);
    }
    .n {
        color: var(--color-ink-13);
        font-size: 0.75rem;
        font-weight: 400;
    }
    .over {
        position: absolute;
        top: 0;
        left: 0;
        border: 1.5px solid var(--accent-ink);
        border-radius: 0.3rem;
        background: color-mix(in oklab, var(--accent) 8%, transparent);
        pointer-events: none;
    }
    .over span {
        position: absolute;
        bottom: calc(100% + 0.3rem);
        left: -1.5px;
        max-width: 16rem;
        overflow: hidden;
        padding: 0.15rem 0.45rem;
        border: 1px solid light-dark(rgb(0 0 0 / 0.1), rgb(255 255 255 / 0.14));
        border-radius: 0.375rem;
        background: light-dark(#fff, #1b1b1d);
        color: var(--accent-ink);
        font-size: 0.75rem;
        font-weight: 550;
        text-overflow: ellipsis;
        white-space: nowrap;
    }
    @media (max-width: 40rem) {
        .name {
            font-size: 0.6875rem;
        }
        .n {
            display: none;
        }
    }

    /* The page while it is on the board. */
    :global(html.boarding) {
        overflow: hidden;
    }
    :global(html.boarding .canvas) {
        overflow-x: clip;
    }
    :global(html.boarding .canvas section[id]) {
        border-color: transparent;
        transform-origin: 0 0;
    }
    /* Each section's frame. Behind its content, in front of the dots. */
    :global(html.boarding .canvas section[id]::before) {
        content: "";
        position: absolute;
        inset: 0 var(--board-pad);
        z-index: -1;
        border: 3px solid light-dark(var(--color-ink-9), #34332f);
        border-radius: 1.5rem;
        background: light-dark(var(--color-page), #11110f);
        box-shadow: 0 60px 120px -60px rgb(0 0 0 / 0.5);
        animation: board-frame 320ms both;
    }
    :global(html.landing .canvas section[id]::before) {
        animation: board-unframe 420ms 160ms both;
    }
    @keyframes -global-board-frame {
        from {
            opacity: 0;
        }
    }
    @keyframes -global-board-unframe {
        to {
            opacity: 0;
        }
    }
    /* Drawn over the page, not in it, so they step aside. */
    :global(:is(.highlight, .margin-note, [data-off-board])) {
        transition: opacity 200ms;
    }
    :global(html.boarding :is(.highlight, .margin-note, [data-off-board])) {
        opacity: 0;
        pointer-events: none;
    }
    @media (max-width: 63.99rem) {
        :global(.home .panel) {
            transition: opacity 200ms;
        }
        :global(html.boarding .home .panel) {
            opacity: 0;
            pointer-events: none;
        }
    }
    @media (prefers-reduced-motion: reduce) {
        .board.ready {
            transition: none;
        }
        :global(html.boarding .canvas section[id]::before) {
            animation: none;
        }
    }
</style>
