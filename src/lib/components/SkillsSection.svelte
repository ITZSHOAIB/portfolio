<script lang="ts">
    import IconMark from "$lib/components/IconMark.svelte";
    import { copy } from "$content/copy";
    import SectionHeading from "$lib/components/SectionHeading.svelte";
    import { skillIcons } from "$lib/icons/portfolioIcons";
    import type { SkillSummary } from "$lib/types/portfolio";

    let { skills }: { skills: SkillSummary } = $props();
</script>

<section
    id="skills"
    class="scroll-mt-24 border-b border-ink-9 py-16 lg:py-18"
>
    <SectionHeading
        eyebrow="Skills"
        title={copy.skills.title}
        description={copy.skills.description}
        compact
    />

    <div class="space-y-6">
        <div class="flex flex-wrap gap-2">
            {#each skills.primary as skill}
                <span
                    class="inline-flex px-3 py-2 items-center gap-2 rounded-md border border-ink-9 bg-control text-sm font-medium whitespace-nowrap text-ink-16 transition hover:border-ink-11 hover:bg-control-hover"
                >
                    <IconMark
                        icon={skillIcons[skill]}
                        label={skill}
                        brandColor
                        class="size-4"
                    />
                    <span>{skill}</span>
                </span>
            {/each}
        </div>

        <div class="border-t border-ink-9 pt-5">
            <div
                class="mb-3 flex flex-wrap items-baseline justify-between gap-3"
            >
                <p
                    class="text-xs font-bold uppercase tracking-[0.14em] text-ink-14"
                >
                    Additional skills
                </p>
                <span class="font-mono text-xs text-ink-12">
                    {skills.total} total
                </span>
            </div>
            <div class="flex flex-wrap gap-1.5">
                {#each skills.secondary as skill}
                    <span
                        class="inline-flex px-2.5 py-2 items-center gap-2 rounded-md border border-ink-9 bg-control text-xs font-medium whitespace-nowrap text-ink-15"
                    >
                        <IconMark
                            icon={skillIcons[skill]}
                            label={skill}
                            brandColor
                            class="size-3"
                        />
                        {skill}
                    </span>
                {/each}
            </div>
        </div>
    </div>
</section>
