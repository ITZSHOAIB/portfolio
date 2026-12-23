<script lang="ts">
    import { tick, type Component } from "svelte";
    import {
        ArrowUpRight,
        BriefcaseBusiness,
        Box,
        Building2,
        CornerDownLeft,
        FileText,
        Frame,
        Hash,
        Keyboard,
        Newspaper,
        Search,
        Sparkles,
        Wrench,
        X,
    } from "@lucide/svelte";
    import type { Command } from "$lib/agent/commands";
    import { keys } from "$lib/shortcuts.svelte";
    import { quotable, snippet, type createFinder, type Hit, type Target } from "$lib/agent/find";

    // The agent's command bar: type, and see where the page answers it. Picking a result
    // closes the bar and sends the cursor there. A combobox: focus stays in the field and
    // the arrow keys move through the list.

    type Point = { x: number; y: number };

    let {
        placeholder,
        finder,
        questions,
        actions,
        onHit,
        onAsk,
        where = "this page",
    }: {
        /** What is searched, as the reader would say it. */
        where?: string;
        placeholder: string;
        finder: ReturnType<typeof createFinder>;
        questions: Command[];
        actions: Command[];
        /** `from` is where the bar's own cursor was, so the agent can leave from there. */
        onHit: (hits: Hit[], index: number, asked: { question: string; missing: string[] }) => void;
        /** Hands what was typed, or a pasted job posting, to an outside assistant. */
        onAsk?: (text: string) => void;
    } = $props();

    // Longer than any question: treat it as a pasted job posting.
    const POSTING = 240;

    let dialog: HTMLDialogElement;
    let input: HTMLInputElement;
    let list = $state<HTMLElement>();
    let text = $state("");
    let active = $state(0);
    let room = $state(0);
    let from: Point | null = null;

    const query = $derived(text.trim());
    const isPosting = $derived(query.length > POSTING);
    const found = $derived(query && !isPosting ? finder.find(query) : { hits: [], missing: [] });

    // Commands whose words start with everything typed: "res" finds the resume.
    const matching = (commands: Command[]) => {
        const typed = query.toLowerCase().split(/\s+/);
        return commands.filter((c) => {
            const words = `${c.label} ${c.words ?? ""}`.toLowerCase().match(/[a-z0-9]+/g) ?? [];
            return typed.every((t) => t.length > 1 && words.some((w) => w.startsWith(t.replace(/[^a-z0-9]+/g, "") || " ")));
        });
    };

    const ICONS: Record<Target["kind"] | "ask" | NonNullable<Command["icon"]>, Component> = {
        work: BriefcaseBusiness,
        role: Building2,
        highlight: Building2,
        project: Box,
        skill: Wrench,
        group: Wrench,
        post: Newspaper,
        ask: Search,
        file: FileText,
        ai: Sparkles,
        section: Hash,
        canvas: Frame,
        keys: Keyboard,
    };

    type Row = { id: string; label: string; icon: Component; hit?: Hit; meta?: string; keys?: string; away?: boolean; run: () => void };
    /** A group without a label is just the results: the first one is the best. */
    type Group = { label?: string; rows: Row[] };

    const groups: Group[] = $derived.by(() => {
        const asRow = (c: Command): Row => ({ id: c.id, label: c.label, icon: ICONS[c.icon ?? "ask"], meta: c.meta, keys: c.keys, run: c.run });
        if (!query) {
            return [{ label: "Suggestions", rows: [...questions, ...actions].filter((c) => !c.quiet).map(asRow) }];
        }
        if (isPosting) {
            return onAsk
                ? [{ label: "Looks like a job posting", rows: [{ id: "posting", label: "Compare it in Claude or ChatGPT", icon: ICONS.ai, run: () => onAsk(query) }] }]
                : [];
        }
        const { hits, missing } = found;
        const hitRow = (hit: Hit, i: number): Row => ({
            id: `hit-${i}`,
            label: hit.passage.title,
            icon: ICONS[hit.passage.target.kind],
            hit,
            meta: hit.passage.section,
            away: hit.passage.target.kind === "post" && !hit.passage.target.onPage,
            run: () => onHit(hits, i, { question: query, missing }),
        });
        const commands = matching([...questions, ...actions.filter((a) => a.icon !== "ai")]).map(asRow);
        // Always the last word: the same question, put to an assistant that can reason about it.
        const outside: Row[] = onAsk
            ? [{ id: "outside", label: `Ask Claude or ChatGPT “${query.length > 36 ? `${query.slice(0, 35)}…` : query}”`, icon: ICONS.ai, run: () => onAsk(query) }]
            : [];
        const out: Group[] = [{ rows: [...commands, ...hits.map(hitRow)] }];
        if (!commands.length && !hits.length) {
            out.push({ label: "Try instead", rows: questions.slice(0, 3).map(asRow) });
        }
        out.push({ label: hits.length || commands.length ? undefined : "Or", rows: outside });
        return out.filter((g) => g.rows.length);
    });
    const rows = $derived(groups.flatMap((g) => g.rows));
    const current = $derived(rows[Math.min(active, rows.length - 1)]);
    const quote = (words: string[]) => words.slice(0, 3).map((w) => `“${w.slice(0, 24)}”`).join(" or ");
    const note = $derived(
        !query || isPosting
            ? ""
            : found.missing.length
              ? `Nothing on ${where} mentions ${quote(found.missing)}.`
              : !rows.some((r) => r.hit) && !matching([...questions, ...actions]).length
                ? `I can't find that on ${where}.`
                : "",
    );
    const status = $derived(
        !query ? "" : [note, found.hits.length ? `${found.hits.length} ${found.hits.length === 1 ? "result" : "results"}.` : ""].join(" ").trim(),
    );

    export function open(typed = "") {
        if (dialog.open) return;
        text = typed;
        active = 0;
        from = null;
        dialog.showModal();
        measure();
        input.focus();
    }
    export function toggle() {
        if (dialog.open) dialog.close();
        else open();
    }
    /** Where the bar's cursor was when a result was picked. */
    export function leftFrom() {
        return from;
    }

    function pick(row: Row | undefined) {
        if (!row) return;
        const icon = dialog.querySelector(".bar-field svg")!.getBoundingClientRect();
        from = { x: icon.left, y: icon.top };
        // Run inside the click, so copying the email still counts as the reader's gesture.
        dialog.close();
        row.run();
    }

    async function move(to: number) {
        if (!rows.length) return;
        active = (to + rows.length) % rows.length;
        await tick();
        list?.querySelector('[aria-selected="true"]')?.scrollIntoView({ block: "nearest" });
    }

    function onKey(e: KeyboardEvent) {
        if (e.isComposing) return;
        if (e.key === "ArrowDown") move(active + 1);
        else if (e.key === "ArrowUp") move(active - 1);
        else if (e.key === "Enter") pick(current);
        else return;
        e.preventDefault();
    }

    // The on-screen keyboard covers the page without resizing it, so size to what is left.
    function measure() {
        room = Math.round(window.visualViewport?.height ?? innerHeight);
    }
    $effect(() => {
        const vv = window.visualViewport;
        vv?.addEventListener("resize", measure);
        return () => vv?.removeEventListener("resize", measure);
    });
</script>

<dialog
    bind:this={dialog}
    class="bar spot"
    aria-label="Ask the site's agent"
    style:--room={room ? `${room}px` : undefined}
    onclick={(e) => e.target === dialog && dialog.close()}
>
    <div class="bar-inner spot-panel">
        <div class="bar-field">
            <Search size={18} strokeWidth={1.75} aria-hidden="true" />
            <input
                bind:this={input}
                bind:value={text}
                oninput={() => (active = 0)}
                onkeydown={onKey}
                type="text"
                role="combobox"
                aria-label={placeholder}
                aria-expanded="true"
                aria-controls="bar-list"
                aria-autocomplete="list"
                aria-activedescendant={current ? `bar-${current.id}` : undefined}
                enterkeyhint="go"
                autocomplete="off"
                autocapitalize="off"
                spellcheck="false"
                {placeholder}
            />
            <button type="button" class="bar-close" onclick={() => dialog.close()}>
                <span class="sr-only">Close</span>
                <span class="keyed">esc</span>
                <X class="touched" size={16} aria-hidden="true" />
            </button>
        </div>

        {#if note}<p class="bar-note">{note}</p>{/if}

        <!-- Focus stays in the field, which owns the keyboard; the rows only take the pointer. -->
        <div bind:this={list} class="bar-list" id="bar-list" role="listbox" aria-label="Results">
            {#each groups as group, g (g)}
                <div class="bar-section" role="group" aria-label={group.label ?? (g ? "Elsewhere" : "Results")}>
                    {#if group.label}<p class="bar-group" aria-hidden="true">{group.label}</p>{/if}
                    {#each group.rows as row (row.id)}
                        {@const Icon = row.icon}
                        <!-- svelte-ignore a11y_click_events_have_key_events -->
                        <div
                            id={`bar-${row.id}`}
                            class="bar-row"
                            role="option"
                            tabindex="-1"
                            aria-selected={row === current}
                            onpointermove={() => (active = rows.indexOf(row))}
                            onclick={() => pick(row)}
                        >
                            <span class="bar-icon"><Icon size={16} strokeWidth={1.75} aria-hidden="true" /></span>
                            <span class="bar-words">
                                <span class="bar-title">{row.label}</span>
                                {#if row.hit && quotable(row.hit)}
                                    <span class="bar-text"
                                        >{#each snippet(quotable(row.hit), row.hit.stems) as part}{#if part.hit}<mark
                                                    >{part.text}</mark
                                                >{:else}{part.text}{/if}{/each}</span
                                    >
                                {/if}
                            </span>
                            {#if row.meta}<span class="bar-meta">{row.meta}</span>{/if}
                            {#if row.keys && keys.on}<kbd aria-hidden="true">{row.keys}</kbd>{/if}
                            <span class="bar-go" aria-hidden="true">
                                {#if row.away}<ArrowUpRight size={14} />{:else}<CornerDownLeft size={14} />{/if}
                            </span>
                        </div>
                    {/each}
                </div>
            {/each}
        </div>

        <p class="sr-only" aria-live="polite">{status}</p>
    </div>
</dialog>

<style>
    .bar-field {
        display: flex;
        flex: none;
        align-items: center;
        gap: 0.8rem;
        padding: 0 0.8rem 0 1.15rem;
        color: var(--t3);
    }
    .bar-field > :global(svg) {
        flex: none;
    }
    /* 16px or more, or iOS zooms the page on focus. */
    .bar-field input {
        min-width: 0;
        flex: 1;
        height: 3.5rem;
        border: 0;
        outline: none;
        background: transparent;
        color: var(--t1);
        caret-color: var(--accent-ink);
        font-size: 1.125rem;
        font-weight: 400;
        letter-spacing: -0.005em;
    }
    .bar-field input::placeholder {
        color: var(--t3);
        opacity: 1;
    }
    .bar-close {
        display: grid;
        min-width: 2rem;
        height: 1.5rem;
        flex: none;
        place-items: center;
        cursor: pointer;
        padding: 0 0.4rem;
        border-radius: var(--radius-md);
        background: var(--on);
        color: var(--t2);
        font-size: 0.75rem;
    }
    .bar-close:hover {
        color: var(--t1);
    }
    .bar-close:focus-visible {
        outline: 2px solid var(--accent-ink);
        outline-offset: 2px;
    }
    .bar-close :global(.touched) {
        display: none;
    }
    .bar-note {
        flex: none;
        margin: 0;
        padding: 0 1.15rem 0.85rem 3.05rem;
        color: var(--t2);
        font-size: 0.8125rem;
    }
    .bar-list {
        min-height: 0;
        flex: 1;
        overflow-y: auto;
        overscroll-behavior: contain;
        padding: 0.5rem;
        border-top: 1px solid var(--line);
    }
    .bar-section + .bar-section {
        margin-top: 0.4rem;
        padding-top: 0.4rem;
        border-top: 1px solid var(--line);
    }
    .bar-group {
        margin: 0;
        padding: 0.35rem 0.65rem 0.4rem;
        color: var(--t2);
        font-size: 0.75rem;
    }
    .bar-row {
        display: flex;
        min-height: 2.75rem;
        align-items: center;
        gap: 0.75rem;
        cursor: pointer;
        padding: 0.4rem 0.65rem;
        border-radius: var(--radius-lg);
        color: var(--t1);
        scroll-margin: 0.5rem 0;
    }
    .bar-row[aria-selected="true"] {
        background: var(--on);
        color: var(--t1);
    }
    .bar-icon {
        display: grid;
        width: 1.25rem;
        flex: none;
        place-items: center;
        color: var(--t3);
    }
    .bar-row[aria-selected="true"] .bar-icon {
        color: var(--t1);
    }
    .bar-words {
        display: grid;
        min-width: 0;
        flex: 1;
        gap: 0.05rem;
    }
    .bar-title,
    .bar-text {
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
    }
    .bar-title {
        font-size: 0.875rem;
        font-weight: 450;
        line-height: 1.4;
    }
    .bar-text {
        color: var(--t2);
        font-size: 0.8125rem;
        line-height: 1.4;
    }
    /* Quiet emphasis, as Spotlight does it: the matched words are simply brighter. */
    .bar-text mark {
        background: none;
        color: var(--t1);
        font-weight: 500;
    }
    .bar-meta {
        flex: none;
        color: var(--t2);
        font-size: 0.75rem;
    }
    kbd {
        display: grid;
        min-width: 1.35rem;
        height: 1.35rem;
        flex: none;
        place-items: center;
        border: 1px solid var(--edge);
        border-radius: var(--radius-sm);
        color: var(--t2);
        font-family: inherit;
        font-size: 0.75rem;
        line-height: 1;
    }
    .bar-go {
        width: 0.875rem;
        flex: none;
        color: var(--t2);
        opacity: 0;
    }
    .bar-row[aria-selected="true"] .bar-go {
        opacity: 1;
    }
    @media (hover: none) {
        kbd,
        .bar-close .keyed,
        .bar-go {
            display: none;
        }
        .bar-close :global(.touched) {
            display: block;
        }
        .bar-close {
            width: 2.25rem;
            height: 2.25rem;
        }
    }
    /* Phones: at the very top, so the keyboard leaves room for results. */
    @media (max-width: 40rem), (max-height: 30rem) {
        .bar-note {
            padding-left: 1.15rem;
        }
    }
</style>
