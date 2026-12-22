<script lang="ts">
    import type { Preview } from "$lib/content/connections";

    // The card under the pointer on the canvas, at a size you can read, in place of the
    // profile's rows.
    let { item }: { item: Preview } = $props();
</script>

<div class="inspector">
    <h2 class="group-label">{item.kind}</h2>
    <p class="title">{item.title}</p>
    <p class="text">{item.text}</p>
    <dl>
        {#each item.rows as row (row.label)}
            <div>
                <dt>{row.label}</dt>
                {#each row.lines as line, i (i)}<dd>{line}</dd>{/each}
            </div>
        {/each}
    </dl>
</div>

<style>
    .inspector {
        animation: in 160ms cubic-bezier(0.22, 1, 0.36, 1);
    }
    @keyframes in {
        from {
            opacity: 0;
            translate: 0 4px;
        }
    }
    .title {
        margin: 0;
        font-size: 1.0625rem;
        font-weight: 600;
        line-height: 1.35;
        letter-spacing: -0.01em;
        text-wrap: balance;
    }
    .text {
        display: -webkit-box;
        margin: 0.4rem 0 0.7rem;
        overflow: hidden;
        -webkit-box-orient: vertical;
        -webkit-line-clamp: 5;
        line-clamp: 5;
        color: var(--color-ink-14);
        font-size: 0.875rem;
        line-height: 1.55;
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
    @media (prefers-reduced-motion: reduce) {
        .inspector {
            animation: none;
        }
    }
</style>
