<script lang="ts">
  import { prefersReducedMotion } from "svelte/motion";
  import type { BlogPost } from "$lib/types/portfolio";

  // A post's cover on a card. The page loads a still, `coverCard` or the full `cover`. `coverAnimated`, an
  // animated image or an MP4/WebM video, comes later: once the page has loaded and the card is
  // near the screen, it fades in over the still. With reduced motion it is never downloaded.
  let {
    post,
    class: className = "",
    eager = false,
  }: { post: Pick<BlogPost, "cover" | "coverAnimated" | "coverCard">; class?: string; eager?: boolean } = $props();

  const isVideo = $derived(/\.(mp4|webm)$/i.test(post.coverAnimated ?? ""));
  let near = $state(false);
  // The animation that is ready to show, so a card given another post starts from its still.
  let ready = $state<string>();
  const motion = $derived(near && !prefersReducedMotion.current ? post.coverAnimated : undefined);
  const motionClass = $derived(`cover-motion ${className} ${ready === motion ? "is-ready" : ""}`);

  function whenNear(node: Element) {
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        near = true;
        observer.disconnect();
      },
      { rootMargin: "150px" },
    );
    const start = () => observer.observe(node);
    if (document.readyState === "complete") start();
    else window.addEventListener("load", start, { once: true });
    return () => {
      window.removeEventListener("load", start);
      observer.disconnect();
    };
  }
</script>

<div class="cover" {@attach whenNear}>
  <img
    class={className}
    src={post.coverCard ?? post.cover}
    alt=""
    width="1200"
    height="630"
    loading={eager ? undefined : "lazy"}
    fetchpriority={eager ? "high" : undefined}
  />
  {#key motion}
    {#if motion && isVideo}
      <video
        class={motionClass}
        src={motion}
        width="1200"
        height="630"
        autoplay
        muted
        loop
        playsinline
        disablepictureinpicture
        aria-hidden="true"
        onplaying={() => (ready = motion)}
      ></video>
    {:else if motion}
      <img class={motionClass} src={motion} alt="" width="1200" height="630" onload={() => (ready = motion)} />
    {/if}
  {/key}
</div>

<style>
  .cover {
    position: relative;
  }
  /* Clicks go through to the card's link. */
  .cover-motion {
    position: absolute;
    inset: 0;
    opacity: 0;
    transition: opacity 0.3s;
    pointer-events: none;
  }
  .cover-motion.is-ready {
    opacity: 1;
  }
</style>
