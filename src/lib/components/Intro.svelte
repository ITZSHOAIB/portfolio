<script lang="ts">
    import Handwritten from "$lib/doodles/Handwritten.svelte";

    // Who this is, said by the person, before the work. Not a section: it has no heading or
    // number key, and the canvas leaves it out.
    let { lead, more }: { lead: string; more?: string } = $props();

    // *These words* are handwritten: every second piece between the stars.
    const pieces = $derived(lead.split("*"));
</script>

<div class="intro border-b border-ink-9 py-12 lg:py-14 short:py-8" data-off-board>
    <p class="lead">{#each pieces as piece, i}{#if i % 2}<Handwritten text={piece} />{:else}{piece}{/if}{/each}</p>
    {#if more}<p class="more">{more}</p>{/if}
</div>

<style>
    .lead {
        color: var(--color-ink-17);
        font-size: clamp(2.125rem, 1.35rem + 2.4vw, 3.5rem);
        font-weight: 600;
        line-height: 1.22;
        letter-spacing: -0.035em;
        text-wrap: balance;
    }
    .more {
        max-width: 38rem;
        margin-top: 1.5rem;
        color: var(--color-ink-14);
        font-size: 1rem;
        line-height: 1.75;
        text-wrap: pretty;
    }
    /* Short laptop screens: the work still starts on the first one. */
    @media (min-width: 1024px) and (max-height: 860px) {
        .lead {
            font-size: 2.5rem;
        }
        .more {
            margin-top: 1rem;
        }
    }
</style>
