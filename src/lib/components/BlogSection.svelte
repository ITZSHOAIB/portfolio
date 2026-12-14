<script lang="ts">
  import { ArrowUpRight, FileText } from "@lucide/svelte";
  import type { BlogPost } from "$lib/types/portfolio";

  let { posts }: { posts: BlogPost[] } = $props();
</script>

<section
  id="blog"
  class="scroll-mt-24 border-b border-ink-9 py-16 lg:py-18"
>
  <div class="grid gap-5 lg:grid-cols-[14rem_1fr]">
    <div class="flex items-baseline justify-between gap-4 lg:block">
      <p class="text-sm font-bold uppercase tracking-[0.14em] text-ink-14">
        Blog
      </p>
      <a
        class="text-sm font-medium text-ink-14 transition hover:text-ink-17 lg:mt-3 lg:inline-block"
        href="/blog">All posts →</a
      >
    </div>
    <div class="grid gap-4">
      {#each posts as post}
        <a
          class="group rounded-lg border border-ink-9 bg-surface p-5 transition hover:border-ink-11 hover:bg-surface-hover"
          href={`/blog/${post.slug}`}
        >
          <div
            class="mb-5 inline-flex items-center gap-2 rounded-md border border-ink-9 bg-control px-3 py-2 text-sm font-semibold text-ink-16"
          >
            <FileText class="size-4 text-ink-14" />
            {post.published} · {post.readingMinutes} min read
          </div>
          <div class="flex items-start justify-between gap-4">
            <h3 class="text-2xl font-semibold leading-tight tracking-tight sm:text-3xl">
              {post.title}
            </h3>
            <ArrowUpRight
              class="size-5 shrink-0 text-ink-14 transition group-hover:text-ink-17"
            />
          </div>
          <p class="mt-4 max-w-2xl text-sm leading-7 text-ink-14">
            {post.description}
          </p>
        </a>
      {/each}
    </div>
  </div>
</section>
