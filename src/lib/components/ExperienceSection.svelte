<script lang="ts">
  import { ArrowUpRight, ChevronDown } from "@lucide/svelte";
  import { copy } from "$content/copy";
  import IconMark from "$lib/components/IconMark.svelte";
  import SectionHeading from "$lib/components/SectionHeading.svelte";
  import { skillIcons } from "$lib/icons/portfolioIcons";
  import type { ExperienceItem } from "$lib/types/portfolio";

  let { experience }: { experience: ExperienceItem[] } = $props();
</script>

<section
  id="experience"
  class="scroll-mt-24 border-b border-ink-9 py-16 lg:py-18"
>
  <SectionHeading
    eyebrow="Experience"
    title={copy.experience.title}
    description={copy.experience.description}
  />

  <div class="divide-y divide-ink-9 overflow-hidden rounded-lg border border-ink-9 bg-ink-3">
    {#each experience as item, index}
      <details class="group transition-colors open:bg-ink-4" open={index === 0}>
        <summary
          class="grid cursor-pointer list-none gap-5 p-5 outline-none transition hover:bg-ink-5 focus-visible:bg-ink-5 sm:p-6 md:grid-cols-[minmax(0,1fr)_auto] [&::-webkit-details-marker]:hidden"
        >
          <div class="min-w-0">
            <p class="text-xs font-semibold uppercase tracking-[0.14em] text-ink-14">
              {item.role}
            </p>
            <h3 class="mt-2 text-xl font-semibold tracking-tight text-ink-17">
              {item.company}
            </h3>
            <div class="mt-2.5 flex flex-wrap items-center gap-x-3 gap-y-1">
              {#each item.links as link}
                <a
                  class="inline-flex items-center gap-0.5 text-[0.68rem] font-medium text-ink-14 underline decoration-ink-10 decoration-1 underline-offset-3 transition hover:text-ink-17 hover:decoration-ink-12"
                  href={link.href}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  {link.label}
                  <ArrowUpRight class="size-2.5 text-ink-12" />
                </a>
              {/each}
            </div>
          </div>
          <div class="flex items-center justify-between gap-4 md:justify-end md:text-right">
            <p class="text-sm font-medium whitespace-nowrap text-ink-14">
              {item.period}
            </p>
            <span
              class="inline-flex size-8 shrink-0 items-center justify-center rounded-md border border-ink-10 text-ink-14 transition group-hover:border-ink-11 group-hover:text-ink-17 group-open:rotate-180 group-open:border-ink-12"
            >
              <ChevronDown class="size-4" />
            </span>
          </div>
        </summary>

        <div class="border-t border-ink-9 px-5 pb-6 pt-5 sm:px-6">
          <p class="max-w-3xl text-sm leading-7 text-ink-15">
            {item.summary}
          </p>

          <ul class="mt-4 max-w-3xl space-y-3">
            {#each item.highlights as highlight}
              <li class="flex gap-3 text-sm leading-7 text-ink-14">
                <span
                  class="mt-3 size-1 shrink-0 rounded-full bg-ink-12"
                  aria-hidden="true"
                ></span>
                <span>{highlight}</span>
              </li>
            {/each}
          </ul>

          <div class="mt-5 flex flex-wrap gap-2 border-t border-ink-9 pt-5">
            {#each item.stack as tag}
              <span
                class="inline-flex min-h-8 items-center gap-1.5 rounded-md border border-ink-9 bg-ink-5 px-2.5 text-xs font-medium text-ink-15"
              >
                <IconMark
                  icon={skillIcons[tag]}
                  label={tag}
                  brandColor
                  class="size-3.5"
                />
                {tag}
              </span>
            {/each}
          </div>
        </div>
      </details>
    {/each}
  </div>
</section>
