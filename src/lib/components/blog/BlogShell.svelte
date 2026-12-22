<script lang="ts">
  import { ArrowLeft, Rss } from "@lucide/svelte";
  import type { Snippet } from "svelte";
  import { site } from "$content/site";
  import Key from "$lib/components/Key.svelte";
  import SearchButton from "$lib/components/SearchButton.svelte";
  import ThemeMenu from "$lib/components/ThemeMenu.svelte";
  import { keys } from "$lib/shortcuts.svelte";
  import "$lib/styles/blog.css";

  let {
    children,
    width = "max-w-3xl",
    page,
  }: { children: Snippet; width?: string; page?: "blog" } = $props();
</script>

<div class="blog-page min-h-screen bg-page text-ink-17">
  <a class="skip-link" href="#main">Skip to content</a>
  <header class="border-b border-ink-9">
    <div class="mx-auto flex min-h-16 max-w-5xl items-center justify-between px-4">
      <a
        class="inline-flex items-center gap-2 text-sm font-medium text-ink-14 transition hover:text-ink-17"
        href="/"
      >
        <ArrowLeft class="size-4" aria-hidden="true" />
        {site.name}
      </a>
      <nav class="flex items-center gap-5 text-sm font-medium text-ink-14" aria-label="Blog">
        {#if site.features.agent}<SearchButton />{/if}
        <a class="transition hover:text-ink-17" href="/blog" aria-current={page === "blog" ? "page" : undefined}>Blog</a>
        <a
          class="inline-flex items-center gap-1.5 transition hover:text-ink-17"
          href="/rss.xml"
          aria-label="RSS feed"
        >
          <Rss class="size-4" aria-hidden="true" />
        </a>
        <ThemeMenu class="-mx-1.5" />
      </nav>
    </div>
  </header>

  <main id="main" tabindex="-1" class={`mx-auto px-4 py-12 outline-none sm:py-16 ${width}`}>
    {@render children()}
  </main>

  <footer class="border-t border-ink-9">
    <div
      class="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-3 px-4 py-6 text-sm text-ink-13"
    >
      <span>© {new Date().getFullYear()} {site.name}</span>
      <span class="flex gap-4">
        <button type="button" class="inline-flex cursor-pointer items-center gap-1.5 transition hover:text-ink-17 [@media(hover:none)]:hidden" onclick={() => (keys.help = true)}>Keyboard shortcuts <Key of="?" /></button>
        <a class="transition hover:text-ink-17" href="/rss.xml">RSS</a>
        <a class="transition hover:text-ink-17" href="/feed.json">JSON Feed</a>
      </span>
    </div>
  </footer>
</div>
