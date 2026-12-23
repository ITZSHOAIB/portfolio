<script lang="ts">
    import { onMount, tick } from "svelte";
    import { goto } from "$app/navigation";
    import { page } from "$app/state";
    import { site } from "$content/site";
    import { SECTIONS } from "$lib/content/home";
    import { can, canvas, fallBackTo, isMac, keys, readKeys, search, section, setKeys } from "$lib/shortcuts.svelte";
    import type SiteSearch from "./SiteSearch.svelte";

    // The keys that work on every page, and the list that explains them.

    const sections = SECTIONS.filter((s) => s.id !== "blog" || site.features.blog);
    let mac = $state(false);
    let help: HTMLDialogElement;

    // ---- Search away from the home page ----------------------------------------------------

    let Search = $state.raw<typeof SiteSearch>();
    let elsewhere = $state<SiteSearch>();
    // While it loads: what has been typed for it already, or null once it is there.
    let early: string | null = null;
    let dropped = false;
    async function load() {
        Search ??= (await import("./SiteSearch.svelte")).default;
    }
    const loaded = () => elsewhere;
    async function searchElsewhere() {
        // Without the agent there is no search; the list of keys is the next best thing.
        if (!site.features.agent) return void (keys.help = true);
        if (loaded()) return loaded()?.toggle();
        if (early !== null) return;
        early = "";
        dropped = false;
        let typed = "";
        try {
            await load();
            await tick();
        } finally {
            typed = early;
            early = null;
        }
        if (!dropped) loaded()?.open(typed);
    }
    fallBackTo({ search: searchElsewhere, section: (id) => void goto(`/#${id}`) });

    // ---- The keys --------------------------------------------------------------------------

    const typing = (el: EventTarget | null) =>
        el instanceof HTMLElement &&
        (el.isContentEditable || el.matches("textarea, select, input:not([type='checkbox'], [type='radio'], [type='button'])") || !!el.closest("[role='menu'], [role='listbox']"));

    // Through the posts on a list, or from one post to the next.
    function step(by: 1 | -1) {
        const route = page.route.id;
        if (route === "/blog/[slug]") {
            const { older, newer } = page.data as { older?: { slug: string }; newer?: { slug: string } };
            const to = by === 1 ? older : newer;
            if (to) void goto(`/blog/${to.slug}`);
            return true;
        }
        if (route !== "/blog" && route !== "/tags/[tag]") return false;
        const posts = [...document.querySelectorAll<HTMLElement>("main article :is(h2, h3) a[href^='/blog/']")];
        const at = posts.findIndex((a) => a === document.activeElement);
        const to = posts[at === -1 ? 0 : at + by];
        to?.focus({ preventScroll: true });
        to?.closest("article")?.scrollIntoView({ block: "center" });
        return true;
    }

    /** True when the key did something here. */
    function press(key: string, repeat: boolean) {
        if (key === "j") return step(1);
        if (key === "k") return step(-1);
        if (repeat) return false;
        if (key === "/") return (search(), true);
        if (key === "?") return (keys.help = true);
        if (key === "c" && can("canvas")) return (canvas(), true);
        const to = /^[1-9]$/.test(key) && sections[Number(key) - 1];
        return to ? (section(to.id), true) : false;
    }

    function onKey(e: KeyboardEvent) {
        if (e.defaultPrevented || e.isComposing) return;
        // On a Mac, Ctrl + K is an editing key in text fields, so only ⌘ counts there.
        const main = mac ? e.metaKey && !e.ctrlKey : e.ctrlKey && !e.metaKey;
        if (main && !e.altKey && !e.shiftKey && e.key.toLowerCase() === "k") {
            // Leave it alone while another dialog is open.
            if (document.querySelector("dialog[open]:not(.bar)")) return;
            e.preventDefault();
            if (!e.repeat) search();
            return;
        }
        // Ctrl or ⌘ on its own away from home: K is likely next, so have the search ready.
        if ((e.key === "Control" || e.key === "Meta") && page.route.id !== "/" && site.features.agent) void load().catch(() => {});
        if (e.ctrlKey || e.metaKey || e.altKey) return;
        if (early !== null) {
            if (e.key === "Escape") dropped = true;
            else if (e.key === "Backspace") early = early.slice(0, -1);
            else if (e.key.length === 1) early += e.key;
            else return;
            e.preventDefault();
            return;
        }
        if (!keys.on) return;
        if (typing(e.target) || document.querySelector("dialog[open]")) return;
        if (press(e.key.length === 1 ? e.key.toLowerCase() : e.key, e.repeat)) e.preventDefault();
    }

    onMount(() => {
        mac = isMac();
        readKeys();
    });
    $effect(() => {
        if (keys.help && !help.open) help.showModal();
    });

    const lists = $derived([
        {
            name: "Everywhere",
            rows: [
                ...(site.features.agent
                    ? [{ does: "Search", keys: [mac ? "⌘" : "Ctrl", "K"], always: true }, { does: "Search, the short way", keys: ["/"] }]
                    : []),
                { does: "Go to a section of the home page", keys: ["1", "–", String(sections.length)] },
                { does: "This list", keys: ["?"] },
            ],
        },
        {
            name: "Home page",
            rows: [
                { does: "Page or canvas view", keys: ["C"] },
                { does: "Zoom the canvas, or fit it", keys: ["+", "−", "0"] },
                { does: "Move the canvas", keys: ["←", "↑", "↓", "→"], always: true },
                { does: "Back to the page", keys: ["Esc"], always: true },
            ],
        },
        ...(site.features.blog ? [{ name: "Blog", rows: [{ does: "Next or previous post", keys: ["J", "K"] }] }] : []),
    ] as { name: string; rows: { does: string; keys: string[]; always?: boolean }[] }[]);
</script>

<svelte:window onkeydown={onKey} />

{#if Search && page.route.id !== "/"}
    <Search bind:this={elsewhere} {sections} />
{/if}

<dialog
    bind:this={help}
    class="spot keys"
    aria-labelledby="keys-title"
    onclose={() => (keys.help = false)}
    onclick={(e) => e.target === help && help.close()}
>
    <div class="spot-panel">
        <div class="top">
            <h2 id="keys-title">Keyboard shortcuts</h2>
            <button type="button" class="close" onclick={() => help.close()}><span class="sr-only">Close</span><span aria-hidden="true">esc</span></button>
        </div>
        <!-- svelte-ignore a11y_no_noninteractive_tabindex -->
        <div class="lists" role="region" aria-labelledby="keys-title" tabindex="0">
            {#each lists as list (list.name)}
                <h3>{list.name}</h3>
                <dl>
                    {#each list.rows as row (row.does)}
                        <div class:off={!keys.on && !row.always}>
                            <dt>{row.does}</dt>
                            <dd>{#each row.keys as k}{#if k === "–"}<span>to</span>{:else}<kbd>{k}</kbd>{/if}{/each}</dd>
                        </div>
                    {/each}
                </dl>
            {/each}
        </div>
        <label class="switch">
            <span>
                Single-key shortcuts
                <small>Turn them off if they clash with a screen reader or voice control.</small>
            </span>
            <input type="checkbox" role="switch" checked={keys.on} onchange={(e) => setKeys(e.currentTarget.checked)} />
        </label>
    </div>
</dialog>

<style>
    dialog.keys {
        width: min(27rem, calc(100vw - 1.5rem));
    }
    .top {
        display: flex;
        flex: none;
        align-items: center;
        justify-content: space-between;
        padding: 0.9rem 0.9rem 0.8rem 1.15rem;
        border-bottom: 1px solid var(--line);
    }
    h2 {
        margin: 0;
        font-size: 0.9375rem;
        font-weight: 600;
    }
    .close {
        height: 1.5rem;
        cursor: pointer;
        padding: 0 0.45rem;
        border-radius: var(--radius-md);
        background: var(--on);
        color: var(--t2);
        font-size: 0.75rem;
    }
    .close:hover {
        color: var(--t1);
    }
    .close:focus-visible,
    .lists:focus-visible,
    input:focus-visible {
        outline: 2px solid var(--accent-ink);
        outline-offset: 2px;
    }
    .lists {
        min-height: 0;
        flex: 1;
        overflow-y: auto;
        overscroll-behavior: contain;
        padding: 0.35rem 1.15rem 0.9rem;
    }
    .lists:focus-visible {
        outline-offset: -2px;
    }
    h3 {
        margin: 0.8rem 0 0.2rem;
        color: var(--t2);
        font-size: 0.75rem;
        font-weight: 450;
    }
    dl {
        margin: 0;
    }
    dl > div {
        display: flex;
        min-height: 2rem;
        align-items: center;
        justify-content: space-between;
        gap: 1rem;
        font-size: 0.875rem;
    }
    dd {
        display: flex;
        flex: none;
        align-items: center;
        gap: 0.25rem;
        margin: 0;
        color: var(--t2);
        font-size: 0.75rem;
    }
    kbd {
        display: grid;
        min-width: 1.5rem;
        height: 1.5rem;
        place-items: center;
        padding: 0 0.4rem;
        border: 1px solid var(--edge);
        border-radius: var(--radius-md);
        background: var(--on);
        color: var(--t1);
        font-family: inherit;
        font-size: 0.75rem;
        line-height: 1;
    }
    .off dt {
        color: var(--t2);
        text-decoration: line-through;
    }
    .off kbd {
        background: none;
        color: var(--t2);
    }
    .switch {
        display: flex;
        flex: none;
        cursor: pointer;
        align-items: center;
        justify-content: space-between;
        gap: 1rem;
        padding: 0.8rem 1.15rem 0.9rem;
        border-top: 1px solid var(--line);
        font-size: 0.875rem;
    }
    small {
        display: block;
        margin-top: 0.1rem;
        color: var(--t2);
        font-size: 0.75rem;
        line-height: 1.45;
    }
    input {
        position: relative;
        width: 2.25rem;
        height: 1.35rem;
        flex: none;
        cursor: pointer;
        appearance: none;
        border-radius: 1rem;
        background: var(--t3);
        transition: background-color 140ms;
    }
    input::after {
        content: "";
        position: absolute;
        top: 0.175rem;
        left: 0.175rem;
        width: 1rem;
        height: 1rem;
        border-radius: 50%;
        background: light-dark(#fff, #1b1b1d);
        transition: translate 140ms;
    }
    input:checked {
        background: var(--accent-ink);
    }
    input:checked::after {
        translate: 0.9rem 0;
    }
    @media (prefers-reduced-motion: reduce) {
        input,
        input::after {
            transition: none;
        }
    }
</style>
