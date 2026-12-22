<script lang="ts">
  import BlogShell from "$lib/components/blog/BlogShell.svelte";
  import PostCard from "$lib/components/blog/PostCard.svelte";
  import Seo from "$lib/components/blog/Seo.svelte";
  import type { PageData } from "./$types";

  let { data }: { data: PageData } = $props();

  const description = $derived(
    `${data.posts.length} ${data.posts.length === 1 ? "post" : "posts"} tagged ${data.tag} by ${data.site.name}.`,
  );
  // Search results have room for about 155 characters, so there it also names the latest posts.
  const searchDescription = $derived.by(() => {
    let text = description;
    for (const { title } of data.posts) {
      const next = `${text} ${title}${/[.!?]$/.test(title) ? "" : "."}`;
      if (next.length > 155) break;
      text = next;
    }
    return text;
  });
</script>

<Seo
  title={`${data.tag} posts`}
  description={searchDescription}
  path={`/tags/${data.slug}`}
  noindex={data.posts.length < 2}
/>

<BlogShell width="max-w-5xl" list>
  <div class="blog-reveal">
    <p class="frame-label">
      <a class="transition hover:text-ink-17" href="/blog">Blog</a> / Topic
    </p>
    <h1 class="blog-title mt-3 text-3xl font-semibold tracking-tight sm:text-5xl">
      {data.tag}
    </h1>
    <p class="mt-4 text-lg leading-8 text-ink-14">{description}</p>

    <div class="mt-10 grid gap-4 md:grid-cols-2">
      {#each data.posts as post}
        <PostCard {post} stacked />
      {/each}
    </div>
  </div>
</BlogShell>
