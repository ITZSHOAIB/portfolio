<script lang="ts">
  import { ArrowUpRight } from "@lucide/svelte";
  import { copy } from "$content/copy";
  import InspectButton from "$lib/components/InspectButton.svelte";
  import SectionHeading from "$lib/components/SectionHeading.svelte";
  import type { SelectedWork } from "$lib/types/portfolio";

  let { work }: { work: SelectedWork[] } = $props();

  const featured = $derived(work[0]);
  const rest = $derived(work.slice(1));
</script>

{#snippet tags(stack: string[])}
  <p class="font-mono text-xs leading-5 text-ink-12">{stack.join(" · ")}</p>
{/snippet}

{#snippet link(item: SelectedWork)}
  {#if item.href}
    <a
      class="inline-flex items-center gap-1 text-sm font-medium text-ink-16 underline decoration-ink-10 underline-offset-4 transition hover:decoration-ink-14"
      href={item.href}
      target="_blank"
      rel="noopener noreferrer"
    >
      {item.hrefLabel ?? "Learn more"}
      <ArrowUpRight class="size-3.5 text-ink-12" />
    </a>
  {/if}
{/snippet}

<section
  id="work"
  class="scroll-mt-24 border-b border-ink-9 py-16 lg:py-18"
>
  <SectionHeading
    eyebrow="Selected work"
    title={copy.selectedWork.title}
    description={copy.selectedWork.description}
  />

  <div class="grid gap-4">
    {#if featured}
      <article
        class="relative grid overflow-hidden rounded-lg border border-ink-9 bg-surface lg:grid-cols-[minmax(0,1fr)_15rem]"
        data-card={`work:${featured.name}`}
      >
        <InspectButton card={{ kind: "work", title: featured.name }} />
        <div class="flex flex-col gap-5 p-5 sm:p-7">
          <div>
            <p class="text-xs font-semibold uppercase tracking-[0.14em] text-ink-14">
              {featured.context}
            </p>
            <h3 class="mt-2 text-2xl font-semibold tracking-tight text-ink-17">
              {featured.name}
            </h3>
          </div>
          <p class="max-w-2xl text-sm leading-7 text-ink-14">{featured.description}</p>
          <div class="mt-auto flex flex-wrap items-center justify-between gap-4">
            {@render tags(featured.stack)}
            {@render link(featured)}
          </div>
        </div>

        <dl
          class="grid grid-cols-2 gap-px border-t border-ink-9 bg-ink-9 lg:grid-cols-1 lg:border-t-0 lg:border-l"
        >
          {#each featured.metrics as metric}
            <div class="flex flex-col-reverse justify-center bg-surface p-5 sm:p-6">
              <dt class="mt-1 text-xs leading-5 text-ink-14">{metric.label}</dt>
              <dd class="text-2xl font-semibold tracking-tight text-ink-17 sm:text-3xl">
                {metric.value}
              </dd>
            </div>
          {/each}
        </dl>
      </article>
    {/if}

    <div
      class="divide-y divide-ink-9 overflow-hidden rounded-lg border border-ink-9 bg-surface"
    >
      {#each rest as item}
        <article
          class="relative grid gap-4 p-5 sm:grid-cols-[9rem_minmax(0,1fr)] sm:gap-6 sm:p-6"
          data-card={`work:${item.name}`}
        >
          <InspectButton card={{ kind: "work", title: item.name }} />
          <dl>
            {#each item.metrics as metric}
              <div class="flex flex-col-reverse">
                <dt class="text-xs leading-5 text-ink-14">{metric.label}</dt>
                <dd class="text-3xl font-semibold tracking-tight text-ink-17">
                  {metric.value}
                </dd>
              </div>
            {/each}
          </dl>

          <div class="min-w-0">
            <div class="flex flex-wrap items-baseline gap-x-3 gap-y-1">
              <h3 class="text-lg font-semibold tracking-tight text-ink-17">
                {item.name}
              </h3>
              <p class="text-xs font-semibold uppercase tracking-[0.14em] text-ink-12">
                {item.context}
              </p>
            </div>
            <p class="mt-2 max-w-2xl text-sm leading-6 text-ink-14">{item.description}</p>
            <div class="mt-4 flex flex-wrap items-center justify-between gap-3">
              {@render tags(item.stack)}
              {@render link(item)}
            </div>
          </div>
        </article>
      {/each}
    </div>
  </div>
</section>
