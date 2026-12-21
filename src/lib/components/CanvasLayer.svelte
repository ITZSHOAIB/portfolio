<script lang="ts">
    import { onMount } from "svelte";
    import { describe, inspectable, related, relatable } from "$lib/canvas/describe";
    import { canvas } from "$lib/canvas/state.svelte";

    // Drawn over the page in page coordinates: connection lines from the hovered card to
    // what it relates to, and Inspect's outline, size tag and selection.

    type Box = { x: number; y: number; w: number; h: number };

    let lines = $state<{ d: string; end: [number, number]; box: Box }[]>([]);
    let drawn = $state(0);
    let hint = $state<{ up: boolean; text: string } | null>(null);
    let hintX = $state(0);
    let hoverBox = $state<{ box: Box; tag: string } | null>(null);
    let selectBox = $state<Box | null>(null);

    let current: Element | null = null;

    function pageBox(el: Element, pad = 0): Box {
        const r = el.getBoundingClientRect();
        return { x: r.left + scrollX - pad, y: r.top + scrollY - pad, w: r.width + pad * 2, h: r.height + pad * 2 };
    }

    // Lines run at right angles through the gaps, so they never cross a card. A card on the
    // column's left edge is left from its side; any other card through the 16px gap above
    // or below it. Both ends meet in the gutter at x = gx.
    type Point = [number, number];
    function leave(box: Box, gx: number, down: boolean): Point[] {
        if (box.x - gx < 48) {
            const y = box.y + Math.min(36, box.h / 2);
            return [[box.x, y], [gx, y]];
        }
        const x = box.x + 28;
        const edge = down ? box.y + box.h : box.y;
        const lane = down ? edge + 8 : edge - 8;
        return [[x, edge], [x, lane], [gx, lane]];
    }
    function rounded(points: Point[], radius = 10) {
        let d = `M ${points[0][0]} ${points[0][1]}`;
        for (let i = 1; i < points.length - 1; i++) {
            const [px, py] = points[i - 1];
            const [cx, cy] = points[i];
            const [nx, ny] = points[i + 1];
            const r = Math.min(radius, Math.hypot(cx - px, cy - py) / 2, Math.hypot(nx - cx, ny - cy) / 2);
            const inX = cx - Math.sign(cx - px) * r;
            const inY = cy - Math.sign(cy - py) * r;
            const outX = cx + Math.sign(nx - cx) * r;
            const outY = cy + Math.sign(ny - cy) * r;
            d += ` L ${inX} ${inY} Q ${cx} ${cy} ${outX} ${outY}`;
        }
        const [lx, ly] = points[points.length - 1];
        return `${d} L ${lx} ${ly}`;
    }

    function drawLines() {
        const rel = current ? related(current) : null;
        if (!current || !rel) {
            lines = [];
            hint = null;
            return;
        }
        // Lines stay inside the content column, clear of the sticky panel.
        const column = document.querySelector("main > section.min-w-0")?.getBoundingClientRect();
        const minX = (column?.left ?? 0) + scrollX + 8;
        hintX = column ? column.left + column.width / 2 : innerWidth / 2;
        const a = pageBox(current);
        const left = Math.min(a.x, ...rel.els.map((t) => pageBox(t).x));
        const gx = Math.max(minX, left - 24);
        lines = rel.els.map((target) => {
            const b = pageBox(target);
            const down = b.y > a.y;
            const points = [...leave(a, gx, down), ...leave(b, gx, !down).reverse()];
            const end = points[points.length - 1];
            return { d: rounded(points), end: end as [number, number], box: pageBox(target, 4) };
        });
        drawn++;
        const below = rel.els.filter((t) => t.getBoundingClientRect().top > innerHeight - 40).length;
        const above = rel.els.filter((t) => t.getBoundingClientRect().bottom < 40).length;
        hint = below || above ? { up: above > below, text: rel.label } : null;
    }

    function drawInspect() {
        const h = canvas.inspect ? canvas.hovered : null;
        if (h && h !== canvas.selected) {
            const box = pageBox(h, 3);
            hoverBox = { box, tag: `${describe(h)?.kind ?? "Element"} · ${Math.round(box.w - 6)} × ${Math.round(box.h - 6)}` };
        } else hoverBox = null;
        selectBox = canvas.selected && canvas.by === "you" ? pageBox(canvas.selected, 3) : null;
    }

    $effect(() => {
        // Track the state this depends on, then redraw.
        void [canvas.inspect, canvas.hovered, canvas.selected, canvas.by];
        drawInspect();
    });

    onMount(() => {
        let leave: ReturnType<typeof setTimeout> | undefined;
        const onOver = (e: PointerEvent) => {
            const el = relatable(e.target);
            if (el === current) return;
            clearTimeout(leave);
            if (!el) {
                leave = setTimeout(() => {
                    current = null;
                    drawLines();
                }, 120);
                return;
            }
            current = el;
            drawLines();
        };

        const onMove = (e: PointerEvent) => {
            if (!canvas.inspect || e.pointerType === "touch") return;
            const el = inspectable(e.target);
            if (el !== canvas.hovered) canvas.hovered = el;
        };
        const onFocus = (e: FocusEvent) => {
            if (canvas.inspect) canvas.hovered = inspectable(e.target);
        };

        // While inspecting, a click selects instead of following the link or opening the role.
        const onClick = (e: MouseEvent) => {
            if (!canvas.inspect) return;
            const el = inspectable(e.target);
            if (el) {
                e.preventDefault();
                e.stopPropagation();
                canvas.selected = el;
                canvas.by = "you";
            } else if ((e.target as Element).closest?.("main > section")) {
                canvas.selected = null;
            }
        };

        const onKey = (e: KeyboardEvent) => {
            const typing = (e.target as Element).closest?.("input, textarea, [contenteditable]");
            if (typing || e.ctrlKey || e.metaKey || e.altKey) return;
            if (e.key === "i" || e.key === "I") {
                canvas.inspect = !canvas.inspect;
                if (!canvas.inspect) canvas.hovered = null;
            } else if (e.key === "Escape") {
                if (canvas.selected && canvas.by === "you") canvas.selected = null;
                else if (canvas.inspect) {
                    canvas.inspect = false;
                    canvas.hovered = null;
                }
            }
        };

        // The panel is sticky, so anything in it moves in page coordinates as the page scrolls.
        let frame = 0;
        const onScroll = () => {
            if (frame) return;
            frame = requestAnimationFrame(() => {
                frame = 0;
                drawInspect();
                if (current) drawLines();
            });
        };

        addEventListener("pointerover", onOver, { passive: true });
        addEventListener("pointermove", onMove, { passive: true });
        addEventListener("focusin", onFocus);
        addEventListener("click", onClick, { capture: true });
        addEventListener("keydown", onKey);
        addEventListener("scroll", onScroll, { passive: true });
        addEventListener("resize", onScroll, { passive: true });
        return () => {
            clearTimeout(leave);
            cancelAnimationFrame(frame);
            removeEventListener("pointerover", onOver);
            removeEventListener("pointermove", onMove);
            removeEventListener("focusin", onFocus);
            removeEventListener("click", onClick, { capture: true });
            removeEventListener("keydown", onKey);
            removeEventListener("scroll", onScroll);
            removeEventListener("resize", onScroll);
        };
    });
</script>

<div class="canvas-layer" aria-hidden="true">
    <svg width="100%" height="100%">
        {#key drawn}
            {#each lines as line}
                <rect class="target" x={line.box.x} y={line.box.y} width={line.box.w} height={line.box.h} rx="10" />
                <path class="line" d={line.d} pathLength="1" />
                <circle class="end" cx={line.end[0]} cy={line.end[1]} r="3.5" />
            {/each}
        {/key}
        {#if hoverBox}
            <rect
                class="hover"
                x={hoverBox.box.x}
                y={hoverBox.box.y}
                width={hoverBox.box.w}
                height={hoverBox.box.h}
                rx="8"
            />
        {/if}
        {#if selectBox}
            <rect class="picked" x={selectBox.x} y={selectBox.y} width={selectBox.w} height={selectBox.h} rx="8" />
        {/if}
    </svg>
    {#if hoverBox}
        <span class="tag" style:transform={`translate(${hoverBox.box.x}px, ${hoverBox.box.y - 22}px)`}>
            {hoverBox.tag}
        </span>
    {/if}
</div>

{#if hint}
    <p class="hint" class:up={hint.up} style:left={`${hintX}px`} aria-hidden="true">{hint.up ? "↑" : "↓"} {hint.text}</p>
{/if}

<style>
    .canvas-layer {
        position: absolute;
        inset: 0;
        z-index: 25;
        overflow: clip;
        pointer-events: none;
    }
    svg {
        position: absolute;
        inset: 0;
    }
    .line {
        fill: none;
        stroke: var(--accent);
        stroke-width: 1.5;
        stroke-dasharray: 1;
        stroke-dashoffset: 1;
        animation: draw 420ms cubic-bezier(0.22, 1, 0.36, 1) forwards;
    }
    .end {
        fill: var(--color-page);
        stroke: var(--accent);
        stroke-width: 1.5;
    }
    .target {
        fill: none;
        stroke: color-mix(in oklab, var(--accent) 55%, transparent);
        stroke-width: 1.25;
        stroke-dasharray: 4 4;
    }
    .hover {
        fill: color-mix(in oklab, var(--accent) 5%, transparent);
        stroke: var(--accent);
        stroke-width: 1.25;
        stroke-dasharray: 5 3;
    }
    .picked {
        fill: color-mix(in oklab, var(--accent) 7%, transparent);
        stroke: var(--accent);
        stroke-width: 1.75;
    }
    .tag {
        position: absolute;
        top: 0;
        left: 0;
        padding: 0.1rem 0.4rem;
        border-radius: 0.3rem;
        background: var(--accent);
        color: #06141b;
        font-family: ui-monospace, "SF Mono", "Cascadia Code", Menlo, monospace;
        font-size: 0.6875rem;
        font-weight: 600;
        white-space: nowrap;
    }
    .hint {
        position: fixed;
        bottom: 1.25rem;
        left: 50%;
        z-index: 34;
        translate: -50% 0;
        margin: 0;
        padding: 0.35rem 0.75rem;
        border: 1px solid color-mix(in oklab, var(--accent) 55%, transparent);
        border-radius: 999px;
        background: var(--color-ink-3);
        color: var(--color-ink-16);
        font-family: ui-monospace, "SF Mono", "Cascadia Code", Menlo, monospace;
        font-size: 0.75rem;
        pointer-events: none;
        animation: rise 200ms cubic-bezier(0.22, 1, 0.36, 1) both;
    }
    .hint.up {
        top: 1.25rem;
        bottom: auto;
    }
    @keyframes draw {
        to {
            stroke-dashoffset: 0;
        }
    }
    @keyframes rise {
        from {
            opacity: 0;
            translate: -50% 6px;
        }
    }
    @media (prefers-reduced-motion: reduce) {
        .line {
            animation: none;
            stroke-dashoffset: 0;
        }
        .hint {
            animation: none;
        }
    }
</style>
