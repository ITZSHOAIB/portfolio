<script lang="ts">
    import { onMount } from "svelte";
    import { Minus, Plus } from "@lucide/svelte";
    import { layOut } from "$lib/content/board";

    // The page as a canvas: its sections laid out as one board you can drag and zoom. They are
    // the live sections, not pictures of them; they keep their place in the document and only
    // their transforms change. Clicking a card or a frame flies into it, back on the page.
    //
    // Places on the board are in page pixels ("world"); the camera turns them into screen
    // pixels: screen = world × k + (x, y).
    let {
        sections,
        out = $bindable(false),
        over = $bindable(null),
        onLeavePage,
    }: {
        sections: { id: string; label: string; count?: number }[];
        /** The canvas is showing. */
        out?: boolean;
        /** The data-card of the card under the pointer. */
        over?: string | null;
        /** Called on the way out, to put away what belongs to the page. */
        onLeavePage?: () => void;
    } = $props();

    type Camera = { x: number; y: number; k: number };
    type Box = { x: number; y: number; w: number; h: number };
    type Piece = {
        id: string;
        label: string;
        count?: number;
        el: HTMLElement;
        offset: number;
        /** Its place in the document. */
        page: Box;
        /** Its frame on the board. */
        world: Box;
    };
    type Card = Box & { id: string; name: string };

    const MS = 680;
    const EASE = "cubic-bezier(0.6, 0, 0.12, 1)";
    const MOST = 1.5;

    let phase = $state<"page" | "out" | "board" | "in">("page");
    let pieces = $state.raw<Piece[]>([]);
    let cards = $state.raw<Card[]>([]);
    let hovered = $state.raw<Card | null>(null);
    let cam = $state.raw<Camera>({ x: 0, y: 0, k: 1 });
    // The part of the window the canvas has.
    let area = $state.raw<Box>({ x: 0, y: 0, w: 0, h: 0 });
    let dragging = $state(false);
    let host = $state<HTMLElement>();

    let goal: Camera = { x: 0, y: 0, k: 1 };
    let fitted: Camera = goal;
    let padding = 0;
    let from = { scroll: 0, id: "" };
    let leaveNext = false;
    let running: Animation[] = [];
    let width = 0;

    let reduced = false;
    const barBottom = () =>
        Math.max(0, ...[...document.querySelectorAll("[data-page-bar]")].map((el) => el.getBoundingClientRect()).filter((r) => r.height).map((r) => r.bottom));
    const place = (p: Piece, x: number, y: number, k: number, scroll: number) =>
        `translate(${x - p.page.x}px, ${y - (p.page.y - scroll)}px) scale(${k})`;
    const onScreen = (p: Piece, scroll: number) => p.page.y - scroll < innerHeight && p.page.y + p.page.h - scroll > barBottom();
    const onBoard = (p: Piece, scroll: number) =>
        place(p, (p.world.x + padding) * cam.k + cam.x, p.world.y * cam.k + cam.y, cam.k, scroll);
    // Where the camera puts `p` at full size when `focus` is in its place on the page.
    const around = (p: Piece, focus: Piece, scroll: number) =>
        place(p, focus.page.x + p.world.x - focus.world.x, focus.page.y - scroll + p.world.y - focus.world.y, 1, scroll);

    // ---- Getting ready -------------------------------------------------------------------

    let unready: ReturnType<typeof setTimeout> | undefined;
    let promoted = false;
    function promote(on: boolean) {
        clearTimeout(unready);
        if (on === promoted) return;
        promoted = on;
        for (const { id } of sections) document.getElementById(id)?.style.setProperty("will-change", on ? "transform" : "");
    }
    const nextFrame = () => new Promise(requestAnimationFrame);
    let pictures: Promise<unknown> | undefined;

    /** The canvas is about to open: load and decode the pictures further down the page, and
     * have each section drawn on its own layer, so nothing is left to do once it moves. */
    export function prepare() {
        if (phase !== "page") return;
        pictures ??= Promise.all(
            sections
                .flatMap(({ id }) => [...document.querySelectorAll<HTMLImageElement>(`#${id} img`)])
                .map((img) => {
                    img.loading = "eager";
                    return img.decode().catch(() => {});
                }),
        );
        promote(true);
        unready = setTimeout(() => phase === "page" && promote(false), 4000);
    }

    function measure() {
        const canvas = document.querySelector<HTMLElement>(".canvas")!.getBoundingClientRect();
        const small = innerWidth < 640;
        const edge = small ? 10 : 28;
        const top = barBottom();
        area = { x: canvas.left, y: top, w: canvas.width, h: innerHeight - top };
        padding = small ? 14 : 40;
        // Only behind the canvas, never the sidebar.
        document.querySelector<HTMLElement>(".board-dots")?.style.setProperty("left", `${area.x}px`);
        const measured = sections.flatMap((s) => {
            const el = document.getElementById(s.id);
            if (!el) return [];
            const r = el.getBoundingClientRect();
            return [{ ...s, el, offset: el.offsetTop, page: { x: r.left + scrollX, y: r.top + scrollY, w: r.width, h: r.height } }];
        });
        // The controls keep a strip at the bottom.
        const { scale: k, tiles } = layOut(
            measured.map((m) => ({ w: m.page.w + padding * 2, h: m.page.h })),
            { w: area.w - edge * 2, h: area.h - edge / 2 - (innerHeight < 480 ? 52 : 68) },
            { gap: small ? 8 : 24, label: 28, max: 0.62 },
        );
        pieces = measured.map((m, i) => ({
            ...m,
            world: { x: tiles[i].x / k, y: tiles[i].y / k, w: tiles[i].w / k, h: tiles[i].h / k },
        }));
        fitted = goal = cam = { x: area.x + edge, y: area.y + edge / 2, k };
        cards = pieces.flatMap((p) =>
            [...p.el.querySelectorAll<HTMLElement>("[data-card]")].map((el) => {
                const r = el.getBoundingClientRect();
                return {
                    id: el.dataset.card!,
                    name: el.querySelector("h3")?.textContent?.replace(/\s+/g, " ").trim() ?? "",
                    x: p.world.x + padding + r.left - p.page.x,
                    y: p.world.y + r.top + scrollY - p.page.y,
                    w: r.width,
                    h: r.height,
                };
            }),
        );
        for (const p of pieces) p.el.style.setProperty("--board-pad", `${-padding}px`);
    }
    // Something above may have changed height meanwhile; transforms don't affect offsetTop.
    function refresh() {
        for (const p of pieces) {
            p.page.y += p.el.offsetTop - p.offset;
            p.offset = p.el.offsetTop;
        }
    }

    // ---- The camera ----------------------------------------------------------------------

    const dots = () => document.querySelector<HTMLElement>(".board-dots > div");
    function draw() {
        for (const p of pieces) p.el.style.transform = onBoard(p, scrollY);
        const grid = dots();
        if (!grid) return;
        // The dots belong to the canvas: they move and grow with it, doubling or halving
        // before they get crowded or sparse.
        let step = 73 * cam.k;
        while (step < 16) step *= 2;
        while (step > 34) step /= 2;
        grid.style.backgroundSize = `${step}px ${step}px`;
        grid.style.transform = `translate(${((cam.x - area.x) % step) - step}px, ${((cam.y - area.y) % step) - step}px)`;
    }
    const least = () => fitted.k * 0.6;
    /** Some of the board always stays in view. */
    function within(c: Camera): Camera {
        const k = Math.min(MOST, Math.max(least(), c.k));
        const right = Math.max(...pieces.map((p) => p.world.x + p.world.w)) * k;
        const bottom = Math.max(...pieces.map((p) => p.world.y + p.world.h)) * k;
        const keepX = Math.min(area.w * 0.35, right);
        const keepY = Math.min(area.h * 0.35, bottom);
        return {
            k,
            x: Math.min(area.x + area.w - keepX, Math.max(area.x + keepX - right, c.x)),
            y: Math.min(area.y + area.h - keepY, Math.max(area.y + keepY - bottom, c.y)),
        };
    }
    let loop = 0;
    let rest: ReturnType<typeof setTimeout> | undefined;
    /** Glide to `to`, or be there at once when following a finger. */
    function move(to: Camera, at_once = false) {
        if (phase !== "board") return;
        goal = within(to);
        // Its own layer while it moves; redrawn sharp at the new size when it stops.
        promote(true);
        clearTimeout(rest);
        rest = setTimeout(() => !loop && phase === "board" && promote(false), 160);
        if (at_once || reduced) {
            cam = goal;
            draw();
            return;
        }
        if (loop) return;
        let last = performance.now();
        const frame = (now: number) => {
            loop = 0;
            if (phase !== "board") return;
            const f = 1 - Math.exp(-(now - last) / 70);
            last = now;
            // All three together, in a straight line: the point being zoomed at stays put.
            const next = { x: cam.x + (goal.x - cam.x) * f, y: cam.y + (goal.y - cam.y) * f, k: cam.k + (goal.k - cam.k) * f };
            const there = Math.abs(goal.x - next.x) + Math.abs(goal.y - next.y) < 0.4 && Math.abs(goal.k / next.k - 1) < 0.001;
            cam = there ? goal : next;
            draw();
            if (there) rest = setTimeout(() => phase === "board" && !loop && promote(false), 120);
            else loop = requestAnimationFrame(frame);
        };
        loop = requestAnimationFrame(frame);
    }
    function zoomAt(x: number, y: number, by: number, base = goal, at_once = false) {
        const k = Math.min(MOST, Math.max(least(), base.k * by));
        const r = k / base.k;
        move({ k, x: x - (x - base.x) * r, y: y - (y - base.y) * r }, at_once);
    }
    const step = (by: number) => zoomAt(area.x + area.w / 2, area.y + area.h / 2, by);
    const fit = () => move(fitted);

    // ---- Hands on it ---------------------------------------------------------------------

    // A mouse wheel zooms, a trackpad's two fingers pan, and its pinch (sent as ctrl + wheel)
    // zooms. A run of events keeps the meaning of its first, so a fast swipe never turns into
    // a zoom halfway.
    let wheelMode: "zoom" | "pan" = "pan";
    let wheelAt = 0;
    function onWheel(e: WheelEvent) {
        e.preventDefault();
        if (phase !== "board") return;
        const unit = e.deltaMode === 1 ? 33 : e.deltaMode === 2 ? innerHeight : 1;
        const dx = e.deltaX * unit;
        const dy = e.deltaY * unit;
        if (e.timeStamp - wheelAt > 180) wheelMode = !e.shiftKey && dx === 0 && Math.abs(dy) >= 80 ? "zoom" : "pan";
        wheelAt = e.timeStamp;
        if (e.ctrlKey || e.metaKey) zoomAt(e.clientX, e.clientY, Math.exp(-Math.max(-60, Math.min(60, dy)) * 0.01));
        else if (wheelMode === "zoom") zoomAt(e.clientX, e.clientY, Math.exp(-Math.max(-240, Math.min(240, dy)) * 0.0022));
        else move({ ...goal, x: goal.x - (e.shiftKey && !dx ? dy : dx), y: goal.y - (e.shiftKey && !dx ? 0 : dy) });
    }

    const fingers = new Map<number, { x: number; y: number }>();
    let grip: { cam: Camera; x: number; y: number; apart: number } | null = null;
    let moved = false;
    let trail: { x: number; y: number; t: number }[] = [];
    // The middle of the fingers, and how far apart they are.
    function hold() {
        const at = [...fingers.values()];
        const x = at.reduce((sum, p) => sum + p.x, 0) / at.length;
        const y = at.reduce((sum, p) => sum + p.y, 0) / at.length;
        return { x, y, apart: at.length > 1 ? Math.hypot(at[0].x - at[1].x, at[0].y - at[1].y) : 0 };
    }
    function onDown(e: PointerEvent) {
        if (phase !== "board" || e.button > 1 || (e.target as Element).closest(".hud")) return;
        if (!fingers.size) moved = false;
        fingers.set(e.pointerId, { x: e.clientX, y: e.clientY });
        cancelAnimationFrame(loop);
        loop = 0;
        goal = cam;
        grip = { cam, ...hold() };
        trail = [];
        point(e);
    }
    function onMove(e: PointerEvent) {
        if (!fingers.has(e.pointerId) || !grip) return point(e);
        fingers.set(e.pointerId, { x: e.clientX, y: e.clientY });
        const now = hold();
        if (!moved && fingers.size < 2 && Math.hypot(now.x - grip.x, now.y - grip.y) < 5) return;
        if (!moved) {
            moved = dragging = true;
            hovered = null;
            over = null;
            // Only now: capturing at once would take the click away from the frame.
            for (const id of fingers.keys()) host?.setPointerCapture(id);
        }
        const r = grip.apart && now.apart ? now.apart / grip.apart : 1;
        const k = Math.min(MOST, Math.max(least(), grip.cam.k * r));
        move({ k, x: now.x - ((grip.x - grip.cam.x) * k) / grip.cam.k, y: now.y - ((grip.y - grip.cam.y) * k) / grip.cam.k }, true);
        trail = [...trail.filter((p) => e.timeStamp - p.t < 90), { x: now.x, y: now.y, t: e.timeStamp }];
    }
    function onUp(e: PointerEvent) {
        if (!fingers.delete(e.pointerId)) return;
        if (fingers.size) {
            grip = { cam, ...hold() };
            trail = [];
            return;
        }
        grip = null;
        dragging = false;
        // Let go while moving and it slides on a little.
        const first = trail[0];
        const last = trail.at(-1);
        if (moved && first && last && last.t > first.t && e.timeStamp - last.t < 50) {
            const vx = (last.x - first.x) / (last.t - first.t);
            const vy = (last.y - first.y) / (last.t - first.t);
            if (Math.hypot(vx, vy) > 0.15 && !reduced) move({ ...cam, x: cam.x + vx * 130, y: cam.y + vy * 130 });
        }
    }
    function point(e: PointerEvent) {
        if (dragging) return;
        const x = (e.clientX - cam.x) / cam.k;
        const y = (e.clientY - cam.y) / cam.k;
        const at = (e.target as Element).closest(".hud") ? null : (cards.find((c) => x >= c.x && x <= c.x + c.w && y >= c.y && y <= c.y + c.h) ?? null);
        if (at === hovered) return;
        hovered = at;
        over = e.pointerType === "touch" ? null : (at?.id ?? null);
    }
    function forget() {
        if (dragging) return;
        hovered = null;
        over = null;
    }

    // ---- Between the page and the canvas ---------------------------------------------------

    async function play(moves: { p: Piece; a: string; b: string; fade?: "in" | "out" }[]) {
        if (reduced) return;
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
        await Promise.all(running.map((a) => a.finished.catch(() => {})));
    }
    const settle = () => {
        for (const a of running) a.cancel();
        running = [];
    };

    export async function zoomOut() {
        if (phase !== "page") return;
        prepare();
        clearTimeout(unready);
        onLeavePage?.();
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
            // Not quite 0, so it is really drawn.
            if (fade) p.el.style.opacity = "0.01";
        }
        if (!reduced) {
            await Promise.race([pictures, new Promise((r) => setTimeout(r, 220))]);
            await nextFrame();
            await nextFrame();
        }
        for (const p of pieces) p.el.style.opacity = "";
        await play(moves);
        refresh();
        draw();
        settle();
        promote(false);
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
        cancelAnimationFrame(loop);
        loop = 0;
        clearTimeout(rest);
        fingers.clear();
        grip = null;
        dragging = false;
        forget();
        window.scrollTo({ top: scroll, behavior: "instant" });
        const at = scrollY;
        const moves = pieces.map((p) => {
            const seen = p === focus || onScreen(p, at);
            return { p, a: onBoard(p, at), b: seen ? "translate(0px, 0px) scale(1)" : around(p, focus, at), fade: seen ? undefined : ("out" as const) };
        });
        for (const { p, a } of moves) p.el.style.transform = a;
        document.documentElement.classList.add("landing");
        await play(moves);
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
        const grid = dots();
        if (grid) grid.style.transform = grid.style.backgroundSize = "";
        phase = "page";
        out = false;
        forget();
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
        const top = p.page.y + (r.top - p.world.y * cam.k - cam.y) / cam.k;
        const h = r.height / cam.k;
        return flyIn(p.id, top - Math.max(barBottom() + 60, (innerHeight - h) / 2.4));
    }

    async function press(e: MouseEvent, p: Piece) {
        // The end of a drag is not a click.
        if (e.detail && moved) return;
        const card = hovered;
        // From the keyboard, or on the section's heading: its top.
        if (!e.detail || !card) {
            await flyTo(p.id);
            if (!e.detail) {
                p.el.tabIndex = -1;
                p.el.focus({ preventScroll: true });
            }
            return;
        }
        const el = [...p.el.querySelectorAll<HTMLElement>("[data-card]")].find((c) => c.dataset.card === card.id);
        await (el ? flyToElement(el) : flyTo(p.id));
    }

    function onKey(e: KeyboardEvent) {
        if (phase === "page" || document.querySelector("dialog[open]")) return;
        if (e.key === "Escape") void back();
        else if (e.ctrlKey || e.metaKey || e.altKey) return;
        else if (e.key === "+" || e.key === "=") step(1.4);
        else if (e.key === "-") step(1 / 1.4);
        else if (e.key === "0") fit();
        else if (e.key.startsWith("Arrow")) {
            const d = 120;
            move({ ...goal, x: goal.x + (e.key === "ArrowLeft" ? d : e.key === "ArrowRight" ? -d : 0), y: goal.y + (e.key === "ArrowUp" ? d : e.key === "ArrowDown" ? -d : 0) });
        } else return;
        e.preventDefault();
        e.stopImmediatePropagation();
    }

    // Tabbing to a frame that has been moved out of sight brings the board back.
    function onFocus(e: FocusEvent, p: Piece) {
        if (!(e.currentTarget as Element).matches(":focus-visible")) return;
        const x = p.world.x * cam.k + cam.x;
        const y = p.world.y * cam.k + cam.y;
        if (x < area.x || y < area.y || x + p.world.w * cam.k > area.x + area.w || y + p.world.h * cam.k > area.y + area.h) fit();
    }

    // Not passive: the wheel belongs to the canvas here.
    $effect(() => {
        const el = host;
        el?.addEventListener("wheel", onWheel, { passive: false });
        return () => el?.removeEventListener("wheel", onWheel);
    });

    onMount(() => {
        const calm = matchMedia("(prefers-reduced-motion: reduce)");
        const setCalm = () => (reduced = calm.matches);
        setCalm();
        calm.addEventListener("change", setCalm);
        const onResize = () => {
            // A phone's address bar changes only the height; a new width is a new page.
            if (phase === "page" || innerWidth === width) return;
            const { id } = from;
            reset();
            document.getElementById(id)?.scrollIntoView({ behavior: "instant" });
        };
        addEventListener("keydown", onKey, true);
        addEventListener("resize", onResize);
        // <site>/?board opens on the canvas, for sharing.
        if (new URLSearchParams(location.search).has("board")) document.fonts.ready.then(() => zoomOut());
        return () => {
            calm.removeEventListener("change", setCalm);
            removeEventListener("keydown", onKey, true);
            removeEventListener("resize", onResize);
            if (phase !== "page") reset();
        };
    });
</script>

{#if phase === "out" || phase === "board"}
    <!-- Pointer handling is for moving the canvas; everything it leads to is a button. -->
    <!-- svelte-ignore a11y_no_static_element_interactions -->
    <div
        bind:this={host}
        class="board"
        class:ready={phase === "board"}
        class:dragging
        role="group"
        aria-label="The whole page as a canvas"
        style:left={`${area.x}px`}
        style:top={`${area.y}px`}
        style:width={`${area.w}px`}
        style:height={`${area.h}px`}
        onpointerdown={onDown}
        onpointermove={onMove}
        onpointerup={onUp}
        onpointercancel={onUp}
        onpointerleave={forget}
    >
        {#each pieces as p (p.id)}
            <button
                type="button"
                class="tile"
                style:transform={`translate(${p.world.x * cam.k + cam.x - area.x}px, ${p.world.y * cam.k + cam.y - area.y}px)`}
                style:width={`${p.world.w * cam.k}px`}
                style:height={`${p.world.h * cam.k}px`}
                onclick={(e) => press(e, p)}
                onfocus={(e) => onFocus(e, p)}
            >
                <span class="name"
                    >{p.label}{#if p.count}<span class="n">{p.count}</span>{/if}</span
                >
            </button>
        {/each}
        {#if hovered}
            <div
                class="over"
                style:transform={`translate(${hovered.x * cam.k + cam.x - area.x}px, ${hovered.y * cam.k + cam.y - area.y}px)`}
                style:width={`${hovered.w * cam.k}px`}
                style:height={`${hovered.h * cam.k}px`}
            >
                <span>{hovered.name}</span>
            </div>
        {/if}
        <div class="hud">
            <p>
                <span class="mouse">Drag to move, scroll to zoom, click to open</span>
                <span class="touch">Drag, pinch, tap to open</span>
            </p>
            <div class="controls" role="group" aria-label="Zoom">
                <button type="button" aria-label="Zoom out" onclick={() => step(1 / 1.4)}><Minus size={15} aria-hidden="true" /></button>
                <span class="percent" aria-live="off">{Math.round(cam.k * 100)}%</span>
                <button type="button" aria-label="Zoom in" onclick={() => step(1.4)}><Plus size={15} aria-hidden="true" /></button>
                <button type="button" class="fit" onclick={fit}>Fit</button>
            </div>
        </div>
    </div>
{/if}

<style>
    .board {
        position: fixed;
        z-index: 30;
        overflow: clip;
        pointer-events: none;
        opacity: 0;
        touch-action: none;
        user-select: none;
        -webkit-user-select: none;
    }
    .board.ready {
        cursor: grab;
        pointer-events: auto;
        opacity: 1;
        transition: opacity 180ms;
    }
    .board.dragging,
    .dragging .tile {
        cursor: grabbing;
    }
    .tile {
        position: absolute;
        top: 0;
        left: 0;
        cursor: pointer;
        touch-action: none;
        border-radius: 0.5rem;
        text-align: left;
        outline: 1.5px solid transparent;
        transition: outline-color 140ms;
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
    .hud {
        position: absolute;
        right: 1.25rem;
        bottom: 0.9rem;
        left: 1.75rem;
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 1rem;
        pointer-events: none;
    }
    .hud p {
        margin: 0;
        padding: 0.2rem 0.5rem;
        border-radius: 0.375rem;
        background: color-mix(in oklab, var(--color-page) 82%, transparent);
        color: var(--color-ink-14);
        font-size: 0.75rem;
    }
    .touch {
        display: none;
    }
    .controls {
        display: flex;
        flex: none;
        cursor: default;
        align-items: center;
        gap: 0.125rem;
        padding: 0.25rem;
        border: 1px solid light-dark(rgb(0 0 0 / 0.1), rgb(255 255 255 / 0.14));
        border-radius: 0.625rem;
        background: light-dark(#fff, #1b1b1d);
        box-shadow:
            inset 0 1px 0 light-dark(transparent, rgb(255 255 255 / 0.06)),
            0 12px 32px -12px rgb(0 0 0 / 0.5);
        color: light-dark(#111113, #f5f5f7);
        font-size: 0.8125rem;
        pointer-events: auto;
    }
    .controls button {
        display: grid;
        min-width: 2rem;
        height: 2rem;
        cursor: pointer;
        place-items: center;
        border-radius: 0.4rem;
    }
    .controls button:hover {
        background: light-dark(rgb(0 0 0 / 0.05), rgb(255 255 255 / 0.08));
    }
    .controls button:focus-visible {
        outline: 2px solid var(--accent-ink);
        outline-offset: -1px;
    }
    .controls .fit {
        padding: 0 0.65rem;
    }
    .percent {
        min-width: 2.9rem;
        color: light-dark(#5c5c63, #a5a5ad);
        font-variant-numeric: tabular-nums;
        text-align: center;
    }
    @media (hover: none) {
        .mouse {
            display: none;
        }
        .touch {
            display: inline;
        }
        .controls button {
            min-width: 2.5rem;
            height: 2.5rem;
        }
    }
    @media (max-height: 30rem) {
        .hud {
            bottom: 0.35rem;
        }
        .controls button {
            height: 2.25rem;
        }
    }
    @media (max-width: 40rem) {
        .hud {
            right: 0.6rem;
            left: 0.6rem;
        }
        .name {
            font-size: 0.6875rem;
        }
        .n {
            display: none;
        }
    }

    /* The page while it is on the canvas. */
    :global(html.boarding) {
        overflow: hidden;
    }
    :global(html.boarding .canvas) {
        overflow-x: clip;
        background-image: none;
    }
    :global(.board-dots) {
        display: none;
    }
    :global(html.boarding .board-dots) {
        position: fixed;
        inset: 0;
        display: block;
        overflow: clip;
        pointer-events: none;
    }
    /* Larger than its window by more than one step of the grid, which is as far as it moves. */
    :global(.board-dots > div) {
        position: absolute;
        inset: 0 -40px -40px 0;
        background-image: radial-gradient(circle at 1px 1px, var(--dot) 1px, transparent 1.4px);
        background-size: 22px 22px;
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
