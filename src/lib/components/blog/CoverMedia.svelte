<script lang="ts">
  import type { BlogPost } from "$lib/types/portfolio";

  // A post's cover on a card. `coverAnimated` may be an animated image or an MP4/WebM
  // video; `cover` is the still, used for reduced motion and as the video's poster.
  let {
    post,
    class: className = "",
    eager = false,
  }: { post: Pick<BlogPost, "cover" | "coverAnimated">; class?: string; eager?: boolean } = $props();

  const isVideo = $derived(/\.(mp4|webm)$/i.test(post.coverAnimated ?? ""));
</script>

{#if isVideo}
  <video
    class={`cover-motion ${className}`}
    src={post.coverAnimated}
    poster={post.cover}
    width="1200"
    height="630"
    autoplay
    muted
    loop
    playsinline
    disablepictureinpicture
    preload={eager ? "auto" : "metadata"}
    aria-hidden="true"
  ></video>
  <img
    class={`cover-still ${className}`}
    src={post.cover}
    alt=""
    width="1200"
    height="630"
    loading={eager ? undefined : "lazy"}
  />
{:else}
  <picture class="contents">
    {#if post.coverAnimated}<source media="(prefers-reduced-motion: reduce)" srcset={post.cover} />{/if}
    <img
      class={className}
      src={post.coverAnimated ?? post.cover}
      alt=""
      width="1200"
      height="630"
      loading={eager ? undefined : "lazy"}
      fetchpriority={eager ? "high" : undefined}
    />
  </picture>
{/if}

<style>
  /* The video plays unless the reader prefers reduced motion; then the still shows. */
  .cover-still {
    display: none;
  }
  @media (prefers-reduced-motion: reduce) {
    .cover-motion {
      display: none;
    }
    .cover-still {
      display: block;
    }
  }
</style>
