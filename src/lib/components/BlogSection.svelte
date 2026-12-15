<script lang="ts">
  import PostCard from "$lib/components/blog/PostCard.svelte";
  import type { BlogPost } from "$lib/types/portfolio";

  // The latest few, in the same card as the blog page; the rest are one click away.
  const LATEST = 3;

  let { posts }: { posts: BlogPost[] } = $props();
  const latest = $derived(posts.slice(0, LATEST));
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
        href="/blog">All {posts.length} posts →</a
      >
    </div>
    <div class="grid gap-4">
      {#each latest as post (post.slug)}
        <PostCard {post} level={3} />
      {/each}
    </div>
  </div>
</section>
