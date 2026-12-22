<script lang="ts">
  import { tagSlug } from "$lib/content/tag-slug";

  // A post's topics as one quiet line, each a link to its page. It sits above a card's own link.
  let { tags, class: className = "" }: { tags: string[]; class?: string } = $props();
</script>

{#if tags.length}
  <ul class={`tags relative flex flex-wrap items-center text-xs text-ink-13 ${className}`} aria-label="Topics">
    {#each tags as tag}
      <li><a class="inline-block py-1 transition hover:text-ink-17 hover:underline hover:underline-offset-4" href={`/tags/${tagSlug(tag)}`}>{tag}</a></li>
    {/each}
  </ul>
{/if}

<style>
  .tags {
    font-family: var(--mono);
  }
  li + li::before {
    content: "·";
    margin-inline: 0.5rem;
    color: var(--color-ink-11);
  }
</style>
