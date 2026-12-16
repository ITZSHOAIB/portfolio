<script lang="ts">
  import { ArrowUpRight } from "@lucide/svelte";
  import { tagSlug } from "$lib/content/tag-slug";
  import type { BlogPost } from "$lib/types/portfolio";
  import { formatDate } from "$lib/utils/date";

  let { post }: { post: BlogPost } = $props();
</script>

<article
  class="group relative grid min-w-0 gap-5 rounded-lg border border-ink-9 bg-surface p-5 transition hover:border-ink-11 hover:bg-surface-hover sm:p-6 md:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)] md:items-center md:gap-8"
>
  {#if post.cover}
    <picture class="block w-full min-w-0 md:col-start-2 md:row-start-1">
      {#if post.coverAnimated}<source media="(prefers-reduced-motion: reduce)" srcset={post.cover} />{/if}
      <img
        class="featured-cover"
        src={post.coverAnimated ?? post.cover}
        alt=""
        width="1200"
        height="630"
        fetchpriority="high"
      />
    </picture>
  {/if}
  <div class="mt-0 min-w-0 md:col-start-1 md:row-start-1">
    <p class="flex flex-wrap items-center gap-x-2 text-sm text-ink-14">
      <span class="rounded-md bg-accent/10 px-2 py-0.5 text-xs font-semibold uppercase tracking-[0.12em] text-accent">Latest</span>
      <time datetime={post.published}>{formatDate(post.published)}</time>
      <span aria-hidden="true">·</span>
      <span>{post.readingMinutes} min read</span>
    </p>
    <div class="mt-3 flex items-start justify-between gap-4">
      <h2 class="blog-title text-2xl font-semibold leading-tight">
        <a class="after:absolute after:inset-0" href={`/blog/${post.slug}`}>{post.title}</a>
      </h2>
      <ArrowUpRight
        class="mt-1 size-6 shrink-0 text-ink-14 transition duration-200 group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-ink-17"
        aria-hidden="true"
      />
    </div>
    <p class="mt-3 max-w-2xl leading-7 text-ink-14">{post.description}</p>
    {#if post.tags.length}
      <ul class="relative mt-4 flex flex-wrap gap-2">
        {#each post.tags as tag}
          <li>
            <a
              class="rounded-md border border-ink-9 bg-control px-2 py-1 text-xs font-semibold text-ink-15 transition hover:border-ink-11"
              href={`/tags/${tagSlug(tag)}`}>{tag}</a
            >
          </li>
        {/each}
      </ul>
    {/if}
  </div>
</article>
