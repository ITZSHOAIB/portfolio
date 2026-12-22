<script lang="ts">
  import { ArrowUpRight } from "@lucide/svelte";
  import { copy } from "$content/copy";
  import InspectButton from "$lib/components/InspectButton.svelte";
  import SectionHeading from "$lib/components/SectionHeading.svelte";
  import type { ExperienceItem } from "$lib/types/portfolio";

  // A compact timeline: one line per role (when, where, what in a sentence), with what
  // shipped one tap away. Lighter than the cards above it on purpose, so the page changes
  // pace here. The newest role starts open.
  let { experience }: { experience: ExperienceItem[] } = $props();
</script>

<section id="experience" class="scroll-mt-24 border-b border-ink-9 py-16 lg:py-18">
  <SectionHeading eyebrow="Experience" title={copy.experience.title} description={copy.experience.description} />

  <ol class="timeline">
    {#each experience as item, index}
      <li class="role" class:now={index === 0} data-card={`role:${item.company}`}>
        <InspectButton card={{ kind: "role", title: item.company }} top="0" right="0" />
        <span class="dot" aria-hidden="true"></span>
        <p class="font-mono text-xs text-ink-13">{item.period}</p>
        <h3 class="mt-1 text-lg font-semibold tracking-tight text-ink-17 sm:text-xl">
          {item.company}
          <span class="font-normal text-ink-14">· {item.role}</span>
        </h3>
        <p class="mt-1.5 max-w-3xl text-sm leading-6 text-ink-15">{item.summary}</p>

        <details class="shipped mt-2" open={index === 0}>
          <summary class="cursor-pointer text-sm text-ink-13 hover:text-ink-16">
            What shipped <span class="font-mono text-xs">({item.highlights.length})</span>
          </summary>
          <ul class="mt-3 max-w-3xl space-y-2.5">
            {#each item.highlights as highlight}
              <li class="flex gap-3 text-sm leading-7 text-ink-14">
                <span class="mt-3 size-1 shrink-0 rounded-full bg-ink-12" aria-hidden="true"></span>
                <span>{highlight}</span>
              </li>
            {/each}
          </ul>
          {#if item.links.length}
            <div class="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1">
              {#each item.links as link}
                <a
                  class="inline-flex items-center gap-0.5 text-sm text-ink-14 underline decoration-ink-10 underline-offset-3 transition hover:text-ink-17 hover:decoration-ink-12"
                  href={link.href}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  {link.label}
                  <ArrowUpRight class="size-3 text-ink-12" />
                </a>
              {/each}
            </div>
          {/if}
          <p class="mt-3 font-mono text-xs leading-6 text-ink-12">{item.stack.join(" · ")}</p>
        </details>
      </li>
    {/each}
  </ol>
</section>

<style>
  .timeline {
    position: relative;
    display: grid;
    gap: 2rem;
    padding-left: 1.5rem;
    border-left: 1px solid var(--color-ink-9);
    margin-left: 0.3rem;
  }
  .role {
    position: relative;
  }
  .dot {
    position: absolute;
    left: calc(-1.5rem - 4.5px);
    top: 0.3rem;
    width: 8px;
    height: 8px;
    border-radius: 50%;
    background: var(--color-ink-0);
    border: 1.5px solid var(--color-ink-12);
  }
  .now .dot {
    background: var(--accent);
    border-color: var(--accent);
    box-shadow: 0 0 0 4px color-mix(in oklab, var(--accent) 18%, transparent);
  }
  .shipped summary {
    list-style: none;
    display: inline-flex;
    align-items: center;
    gap: 0.35em;
    min-height: 24px;
  }
  .shipped summary::-webkit-details-marker {
    display: none;
  }
  .shipped summary::after {
    content: "↓";
    transition: rotate 160ms;
  }
  .shipped[open] summary::after {
    rotate: 180deg;
  }
  .shipped summary:focus-visible {
    outline: 2px solid var(--accent-ink);
    outline-offset: 2px;
    border-radius: 4px;
  }
</style>
