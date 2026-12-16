<script lang="ts">
  import { ArrowUpRight } from "@lucide/svelte";
  import { tagSlug } from "$lib/content/tag-slug";
  import type { BlogPost } from "$lib/types/portfolio";
  import { formatDate } from "$lib/utils/date";

  let {
    post,
    level = 2,
    stacked = false,
  }: { post: BlogPost; level?: 2 | 3; stacked?: boolean } = $props();
</script>

<article
  class={`post-card group relative flex flex-col gap-4 rounded-lg border border-ink-9 bg-surface p-5 transition hover:border-ink-11 hover:bg-surface-hover sm:p-6 ${stacked ? "post-card--stacked" : "sm:flex-row sm:items-center sm:gap-8"}`}
>
  {#if post.cover}
    <picture class={`block w-full min-w-0 ${stacked ? "" : "sm:order-2 sm:w-[19rem] sm:shrink-0 sm:self-center"}`}>
      {#if post.coverAnimated}<source media="(prefers-reduced-motion: reduce)" srcset={post.cover} />{/if}
      <img
        class="post-card-cover"
        src={post.coverAnimated ?? post.cover}
        alt=""
        width="1200"
        height="630"
        loading="lazy"
      />
    </picture>
  {/if}
  <div class="min-w-0 flex-1">
    <p class="text-sm text-ink-14">
      <time datetime={post.published}>{formatDate(post.published)}</time>
      · {post.readingMinutes} min read
    </p>
    <div class="mt-3 flex items-start justify-between gap-4">
      <svelte:element
        this={`h${level}`}
        class="text-xl font-semibold leading-snug tracking-tight sm:text-2xl"
      >
        <a class="after:absolute after:inset-0" href={`/blog/${post.slug}`}>
          {post.title}
        </a>
      </svelte:element>
      <ArrowUpRight
        class="size-5 shrink-0 text-ink-14 transition duration-200 group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-ink-17"
        aria-hidden="true"
      />
    </div>
    <p class="mt-3 max-w-2xl text-sm leading-7 text-ink-14">{post.description}</p>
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
