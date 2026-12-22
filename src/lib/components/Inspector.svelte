<script lang="ts">
    import { ArrowUpRight, ChevronDown, X } from "@lucide/svelte";
    import type { Card, Inspection, Place } from "$lib/content/connections";

    // The selected card's properties, in place of the profile's. Everything that points at
    // another card goes there.
    let {
        item,
        onGo,
        onClose,
    }: {
        item: Inspection;
        onGo: (card: Card, why: string) => void;
        onClose?: () => void;
    } = $props();
    let open = $state<string | null>(null);
</script>

{#snippet place(p: Place)}
    {#if p.card}
        <button type="button" class="go" onclick={() => onGo(p.card!, p.why ?? "")}>{p.text}</button>
    {:else if p.href}
        <a class="go" href={p.href} target={p.href.startsWith("/") ? undefined : "_blank"} rel={p.href.startsWith("/") ? undefined : "noopener noreferrer"}
            >{p.text}{#if !p.href.startsWith("/")}<ArrowUpRight size={12} aria-hidden="true" />{/if}</a
        >
    {:else}
        <span>{p.text}</span>
    {/if}
{/snippet}

<div class="inspector">
    <div class="head">
        <h2 class="group-label">{item.kind}</h2>
        {#if onClose}
            <button type="button" class="close" onclick={onClose}><X size={14} aria-hidden="true" /><span class="sr-only">Back to the profile</span></button>
        {/if}
    </div>
    <p class="title">{item.title}</p>
    <dl>
        {#each item.rows as row (row.label)}
            <div>
                <dt>{row.label}</dt>
                {#each row.places as p (p.text)}<dd>{@render place(p)}</dd>{/each}
            </div>
        {/each}
    </dl>
    {#if item.shared.length}
        <p class="sub">Shared tools</p>
        <ul>
            {#each item.shared as s, i (s.tool)}
                <li>
                    <button type="button" class="tool" aria-expanded={open === s.tool} aria-controls={`shared-${i}`} onclick={() => (open = open === s.tool ? null : s.tool)}>
                        <span>{s.tool}</span>
                        <span class="n">{s.places.length} {s.places.length === 1 ? "place" : "places"}</span>
                        <ChevronDown size={13} aria-hidden="true" />
                    </button>
                    <ul id={`shared-${i}`} class="places" hidden={open !== s.tool}>
                        {#each s.places as p (p.text)}<li>{@render place(p)}</li>{/each}
                    </ul>
                </li>
            {/each}
        </ul>
    {/if}
</div>

<style>
    .inspector {
        animation: in 180ms cubic-bezier(0.22, 1, 0.36, 1);
    }
    @keyframes in {
        from {
            opacity: 0;
            translate: 0 4px;
        }
    }
    .head {
        position: relative;
    }
    .close {
        position: absolute;
        right: -0.4rem;
        bottom: -0.35rem;
        display: grid;
        width: 1.75rem;
        height: 1.75rem;
        cursor: pointer;
        place-items: center;
        border-radius: 0.375rem;
        color: var(--color-ink-14);
    }
    .close:hover {
        background: var(--color-control);
        color: var(--color-ink-17);
    }
    .title {
        margin: 0 0 0.6rem;
        font-size: 1.0625rem;
        font-weight: 600;
        line-height: 1.35;
        letter-spacing: -0.01em;
        text-wrap: balance;
    }
    dl {
        display: grid;
        gap: 0.15rem;
        margin: 0;
    }
    dl > div {
        display: grid;
        grid-template-columns: 6.5rem minmax(0, 1fr);
        column-gap: 0.75rem;
        padding: 0.3rem 0;
        font-size: 0.875rem;
        line-height: 1.45;
    }
    dt {
        color: var(--color-ink-13);
        font-family: var(--mono);
        font-size: 0.75rem;
        line-height: 1.7;
    }
    dd {
        grid-column: 2;
        margin: 0;
        color: var(--color-ink-16);
    }
    dd + dd {
        margin-top: 0.3rem;
    }
    .go {
        cursor: pointer;
        color: var(--color-ink-17);
        text-align: left;
        text-decoration: underline;
        text-decoration-color: var(--color-ink-10);
        text-underline-offset: 3px;
    }
    .go:hover {
        text-decoration-color: var(--accent-ink);
    }
    .go :global(svg) {
        display: inline;
        margin-left: 0.2rem;
        color: var(--color-ink-13);
    }
    .sub {
        margin: 0.9rem 0 0.25rem;
        color: var(--color-ink-13);
        font-family: var(--mono);
        font-size: 0.75rem;
    }
    ul {
        margin: 0;
        padding: 0;
        list-style: none;
    }
    .tool {
        display: flex;
        width: calc(100% + 1.2rem);
        min-height: 1.85rem;
        cursor: pointer;
        align-items: center;
        gap: 0.5rem;
        margin: 0 -0.6rem;
        padding: 0 0.6rem;
        border-radius: 0.375rem;
        color: var(--color-ink-16);
        font-size: 0.875rem;
    }
    .tool:hover {
        background: var(--color-control);
    }
    .tool .n {
        margin-left: auto;
        color: var(--color-ink-13);
        font-size: 0.75rem;
    }
    .tool :global(svg) {
        color: var(--color-ink-13);
        transition: rotate 160ms;
    }
    .tool[aria-expanded="true"] :global(svg) {
        rotate: 180deg;
    }
    .places {
        display: grid;
        gap: 0.35rem;
        padding: 0.2rem 0 0.6rem 0.8rem;
        font-size: 0.8125rem;
        line-height: 1.4;
    }
    .places[hidden] {
        display: none;
    }
    button:focus-visible,
    a:focus-visible {
        outline: 2px solid var(--accent-ink);
        outline-offset: 1px;
        border-radius: 0.25rem;
    }
    @media (prefers-reduced-motion: reduce) {
        .inspector {
            animation: none;
        }
    }
</style>
