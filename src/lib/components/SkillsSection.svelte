<script lang="ts">
    import IconMark from "$lib/components/IconMark.svelte";
    import { copy } from "$content/copy";
    import SectionHeading from "$lib/components/SectionHeading.svelte";
    import HandOutline from "$lib/doodles/HandOutline.svelte";
    import { skillIcons } from "$lib/icons/portfolioIcons";
    import type { SkillSummary } from "$lib/types/portfolio";

    // Skills in their groups, each circled by hand like a note on a whiteboard: the
    // featured ones in view, the rest opened in place by the "+N more" at the end of the
    // list (they're in the page either way, for search and find-in-page). The first group
    // gets the accent ink.
    let { skills }: { skills: SkillSummary } = $props();

    let open = $state<Record<string, boolean>>({});
</script>

<section id="skills" class="scroll-mt-24 border-b border-ink-9 py-16 lg:py-18">
    <SectionHeading eyebrow="Skills" title={copy.skills.title} description={copy.skills.description} compact />

    <div class="grid gap-x-7 gap-y-6 sm:grid-cols-2 2xl:grid-cols-3">
        {#each skills.groups as group, i (group.title)}
            <HandOutline seed={i + 1} accent={i === 0} class="px-5 pt-4 pb-4">
                <h3 class="text-base font-semibold tracking-tight text-ink-17">{group.title}</h3>
                <ul id={`skills-${i}`} class="mt-2.5 flex flex-wrap gap-x-4 gap-y-1.5 text-sm text-ink-15">
                    {#each [...group.featured, ...group.more] as skill, k (k)}
                        <li
                            class="inline-flex items-center gap-1.5"
                            class:extra={k >= group.featured.length}
                            hidden={k >= group.featured.length && !open[group.title]}
                        >
                            <IconMark icon={skillIcons[skill]} label={skill} brandColor class="size-4" />
                            {skill}
                        </li>
                    {/each}
                    {#if group.more.length}
                        <li class="inline-flex">
                            <button
                                type="button"
                                class="more"
                                aria-expanded={!!open[group.title]}
                                aria-controls={`skills-${i}`}
                                onclick={() => (open[group.title] = !open[group.title])}
                            >
                                {open[group.title] ? "fewer" : `+${group.more.length} more`}
                            </button>
                        </li>
                    {/if}
                </ul>
            </HandOutline>
        {/each}
    </div>
    <p class="mt-6 font-mono text-xs text-ink-12">{skills.total} skills in all</p>
</section>

<style>
    .more {
        min-height: 24px;
        color: var(--accent-ink);
        text-decoration: underline dashed;
        text-underline-offset: 4px;
        text-decoration-thickness: 1px;
    }
    .more:hover {
        text-decoration-style: solid;
    }
    .extra {
        color: var(--color-ink-14);
        animation: skill-in 220ms cubic-bezier(0.22, 1, 0.36, 1) both;
    }
    @keyframes skill-in {
        from {
            opacity: 0;
            translate: 0 3px;
        }
    }
    @media (prefers-reduced-motion: reduce) {
        .extra {
            animation: none;
        }
    }
</style>
