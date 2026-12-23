<script lang="ts">
  import { ArrowLeft, ArrowRight } from "@lucide/svelte";
  import { initCodeGroups } from "rehype-code-group/client";
  import "rehype-code-group/styles.css";
  import "@fontsource-variable/atkinson-hyperlegible-next/wght.css";
  import "@fontsource-variable/atkinson-hyperlegible-next/wght-italic.css";
  import readingFont from "@fontsource-variable/atkinson-hyperlegible-next/files/atkinson-hyperlegible-next-latin-wght-normal.woff2?url";
  import AskSelection from "$lib/components/blog/AskSelection.svelte";
  import AuthorNote from "$lib/components/blog/AuthorNote.svelte";
  import BlogFigure from "$lib/components/blog/BlogFigure.svelte";
  import BlogShell from "$lib/components/blog/BlogShell.svelte";
  import BuiltWith from "$lib/components/blog/BuiltWith.svelte";
  import PostActions from "$lib/components/blog/PostActions.svelte";
  import PostCard from "$lib/components/blog/PostCard.svelte";
  import ReadingProgress from "$lib/components/blog/ReadingProgress.svelte";
  import Seo from "$lib/components/blog/Seo.svelte";
  import TableOfContents from "$lib/components/blog/TableOfContents.svelte";
  import TagLine from "$lib/components/blog/TagLine.svelte";
  import { socialImagePath } from "$lib/content/social-image";
  import { copyText } from "$lib/utils/clipboard";
  import { formatDate } from "$lib/utils/date";
  import { profile } from "$content/profile";
  import type { PageData } from "./$types";

  let { data }: { data: PageData } = $props();

  let article: HTMLElement | undefined = $state();
  let announcement = $state("");

  // Code-group tabs are plain HTML from the markdown renderer. Re-run when
  // client-side navigation swaps in another post.
  $effect(() => {
    void data.segments;
    if (article) return initCodeGroups(article);
  });

  // Copy buttons in ```prompt boxes are plain HTML from the markdown renderer.
  async function onArticleClick(event: MouseEvent) {
    const button = (event.target as Element).closest<HTMLButtonElement>("[data-prompt-copy]");
    const prompt = button?.closest(".prompt-box")?.querySelector(".prompt-text")?.textContent;
    if (!button || !prompt) return;
    if (await copyText(prompt)) {
      button.textContent = "Copied";
      announcement = "Prompt copied to clipboard";
      setTimeout(() => {
        button.textContent = "Copy";
        announcement = "";
      }, 1600);
    }
  }

  const path = $derived(`/blog/${data.post.slug}`);
  const image = $derived(`${data.site.url}${socialImagePath(data.post)}`);
  const pageUrl = $derived(`${data.site.url}${path}`);
  // Same @id as the Person on the home page, so search engines tie the post to it.
  const author = $derived({
    "@type": "Person",
    "@id": `${data.site.url}/#person`,
    name: data.site.name,
    url: data.site.url,
    sameAs: profile.links.filter((link) => link.href.startsWith("http")).map((link) => link.href),
  });
  const jsonLd = $derived([
    {
      "@context": "https://schema.org",
      "@type": "BlogPosting",
      "@id": `${pageUrl}#post`,
      headline: data.post.title,
      description: data.post.description,
      datePublished: data.post.published,
      dateModified: data.post.updated ?? data.post.published,
      url: pageUrl,
      mainEntityOfPage: { "@type": "WebPage", "@id": pageUrl },
      image: { "@type": "ImageObject", url: image, width: 1200, height: 630 },
      keywords: data.post.tags.join(", "),
      inLanguage: data.site.language,
      timeRequired: `PT${data.post.readingMinutes}M`,
      isPartOf: { "@type": "Blog", "@id": `${data.site.url}/blog`, name: `${data.site.name}: blog` },
      author,
      publisher: author,
    },
    {
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: data.site.name, item: data.site.url },
        { "@type": "ListItem", position: 2, name: "Blog", item: `${data.site.url}/blog` },
        { "@type": "ListItem", position: 3, name: data.post.title, item: pageUrl },
      ],
    },
  ]);
</script>

<Seo
  title={data.post.title}
  description={data.post.description}
  {path}
  {image}
  imageAlt={data.post.title}
  type="article"
  published={data.post.published}
  updated={data.post.updated}
  tags={data.post.tags}
  {jsonLd}
/>

<svelte:head>
  <link rel="preload" href={readingFont} as="font" type="font/woff2" crossorigin="anonymous" />
  <link rel="alternate" type="text/markdown" href={`${path}.md`} title="This post as markdown" />
</svelte:head>

<ReadingProgress />
<p class="sr-only" role="status">{announcement}</p>
<AskSelection root={article} post={{ title: data.post.title, url: data.url }} />

<BlogShell width="max-w-5xl">
  <div class="reading-font xl:grid xl:grid-cols-[minmax(0,48rem)_14rem] xl:gap-14">
    <article class="blog-reveal min-w-0">
      <p class="text-sm text-ink-14">
        <time datetime={data.post.published}>{formatDate(data.post.published)}</time>
        · {data.post.readingMinutes} min read
        {#if data.post.updated}
          · Updated <time datetime={data.post.updated}>{formatDate(data.post.updated)}</time>
        {/if}
      </p>
      <h1
        class="blog-title mt-3 text-3xl font-semibold leading-tight tracking-tight sm:text-5xl"
      >
        {data.post.title}
      </h1>
      <p class="mt-4 max-w-[38rem] text-lg leading-8 text-prose-quiet">{data.post.description}</p>
      <div class="mt-6"><PostActions title={data.post.title} markdownPath={`${path}.md`} markdownUrl={data.markdownUrl} /></div>

      <div class="mt-8 xl:hidden"><TableOfContents items={data.toc} variant="inline" /></div>

      <!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions -->
      <div class="prose-post mt-10" bind:this={article} onclick={onArticleClick}>
        {#each data.segments as segment}
          {#if segment.type === "html"}
            {@html segment.html}
          {:else}
            <BlogFigure id={segment.id} />
          {/if}
        {/each}
      </div>

      <TagLine tags={data.post.tags} class="mt-12" />

      {#if data.projects.length}
        <BuiltWith projects={data.projects} />
      {/if}

      <AuthorNote />

      {#if data.newer || data.older}
        <nav class="mt-16 grid gap-3 sm:grid-cols-2" aria-label="More posts">
          {#if data.newer}
            <a
              class="rounded-lg border border-ink-9 bg-surface p-4 transition hover:border-ink-11"
              href={`/blog/${data.newer.slug}`}
            >
              <span class="flex items-center gap-1.5 text-xs text-ink-14">
                <ArrowLeft class="size-3.5" /> Newer
              </span>
              <span class="mt-1 block font-semibold">{data.newer.title}</span>
            </a>
          {:else}<span></span>{/if}
          {#if data.older}
            <a
              class="rounded-lg border border-ink-9 bg-surface p-4 text-right transition hover:border-ink-11 sm:col-start-2"
              href={`/blog/${data.older.slug}`}
            >
              <span class="flex items-center justify-end gap-1.5 text-xs text-ink-14">
                Older <ArrowRight class="size-3.5" />
              </span>
              <span class="mt-1 block font-semibold">{data.older.title}</span>
            </a>
          {/if}
        </nav>
      {/if}

      {#if data.related.length}
        <section class="mt-14">
          <h2 class="frame-label mb-4">Related posts</h2>
          <div class="grid gap-4">
            {#each data.related as post}
              <PostCard {post} level={3} />
            {/each}
          </div>
        </section>
      {/if}
    </article>

    <aside class="hidden xl:block">
      <div class="sticky top-8">
        <TableOfContents items={data.toc} variant="sidebar" />
      </div>
    </aside>
  </div>
</BlogShell>
