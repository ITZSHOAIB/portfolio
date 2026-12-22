<script lang="ts">
    // Who this is, said by the person, before the work. Not a section: it has no heading or
    // number key, and the canvas leaves it out.
    let { lead, more }: { lead: string; more?: string } = $props();
</script>

<div class="intro border-b border-ink-9 py-12 lg:py-16 short:py-10" data-off-board>
    <p class="lead">{lead}</p>
    {#if more}<p class="more">{more}</p>{/if}
</div>

<style>
    .lead {
        max-width: 22em;
        color: var(--color-ink-17);
        font-size: clamp(1.5rem, 1.2rem + 1.2vw, 2.125rem);
        font-weight: 500;
        line-height: 1.3;
        letter-spacing: -0.02em;
        text-wrap: balance;
    }
    .more {
        max-width: 38rem;
        margin-top: 1rem;
        color: var(--color-ink-14);
        font-size: 1rem;
        line-height: 1.75;
        text-wrap: pretty;
    }
</style>
