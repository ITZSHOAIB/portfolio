<script lang="ts">
  import { Search, X } from "@lucide/svelte";
  import type { PostFilter } from "$lib/content/blog-filter";
  import { isFiltering } from "$lib/content/blog-filter";
  import type { TagSummary } from "$lib/content/blog-queries";

  let {
    filter = $bindable(),
    tags,
    projects,
    shown,
    total,
    ready,
  }: {
    filter: PostFilter;
    tags: TagSummary[];
    projects: string[];
    shown: number;
    total: number;
    /** Before the page wakes up, topics are plain links to their pages. */
    ready: boolean;
  } = $props();

  const filtering = $derived(isFiltering(filter));

  // Topics with several posts are worth a filter at first sight; the rest, and the projects,
  // are one click away. A filter that is on always shows.
  let all = $state(false);
  const common = $derived(tags.some((t) => t.count > 1) ? tags.filter((t) => t.count > 1) : tags.slice(0, 4));
  const topics = $derived(all ? tags : tags.filter((t) => common.includes(t) || t.slug === filter.tag));
  const inProjects = $derived(all ? projects : projects.filter((p) => p === filter.project));
  const more = $derived(tags.length - common.length + projects.length);

  const chip = "rounded-md border px-2.5 py-1 text-xs! font-semibold transition hover:border-ink-11";
  const on = "border-accent bg-accent/10 text-accent";
  const off = "border-ink-9 bg-control text-ink-15";
</script>

<div class="mt-8 grid gap-3" role="search">
  <div class="flex flex-wrap items-center gap-2">
    <div class="relative w-full sm:mr-2 sm:w-64">
      <label class="sr-only" for="blog-search">Search posts</label>
      <Search
        class="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-ink-13"
        aria-hidden="true"
      />
      <input
        id="blog-search"
        type="search"
        bind:value={filter.q}
        disabled={!ready}
        placeholder="Search posts"
        autocomplete="off"
        class="w-full rounded-lg border border-ink-9 bg-surface py-2 pl-9 pr-3 text-sm text-ink-17 placeholder:text-ink-13 transition hover:border-ink-11"
      />
    </div>
    <div class="contents" aria-label="Filter by topic" role="group">
      {#each topics as { tag, slug, count } (slug)}
        {#if ready}
          <button
            type="button"
            class={`${chip} ${filter.tag === slug ? on : off}`}
            aria-pressed={filter.tag === slug}
            onclick={() => (filter.tag = filter.tag === slug ? "" : slug)}
            >{tag} <span class="text-ink-13">{count}</span></button
          >
        {:else}
          <a class={`${chip} ${off}`} href={`/tags/${slug}`}>{tag} <span class="text-ink-13">{count}</span></a>
        {/if}
      {/each}
    </div>
    {#if more > 0}
      <button
        type="button"
        class="px-1.5 py-1 text-xs! font-medium text-ink-14 transition hover:text-ink-17"
        aria-expanded={all}
        disabled={!ready}
        onclick={() => (all = !all)}>{all ? "Fewer" : `+${more} more`}</button
      >
    {/if}
  </div>

  {#if inProjects.length}
    <div class="flex flex-wrap items-center gap-2" aria-label="Filter by project" role="group">
      <span class="frame-label mr-1">Projects</span>
      {#each inProjects as project (project)}
        <button
          type="button"
          class={`${chip} ${filter.project === project ? on : off}`}
          aria-pressed={filter.project === project}
          onclick={() => (filter.project = filter.project === project ? "" : project)}
          >{project}</button
        >
      {/each}
    </div>
  {/if}

  <!-- Only takes space while a filter is active; the live region stays mounted so changes are announced. -->
  <div class={`items-center justify-between gap-3 text-sm text-ink-14 ${filtering ? "flex min-h-6" : "sr-only"}`}>
    <p aria-live="polite">
      {#if filtering}Showing {shown} of {total} {total === 1 ? "post" : "posts"}{/if}
    </p>
    {#if filtering}
      <button
        type="button"
        class="inline-flex items-center gap-1 font-medium text-ink-15 transition hover:text-ink-17"
        onclick={() => (filter = { q: "", tag: "", project: "" })}
      >
        <X class="size-3.5" aria-hidden="true" /> Clear
      </button>
    {/if}
  </div>
</div>
