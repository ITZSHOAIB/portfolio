// Article micro-interactions, added by script so the page reads the same without it:
// blocks below the fold fade up as they scroll into view, and captioned images open
// larger in a dialog. Motion is skipped for people who ask for less.
const REVEAL = ":scope > :is(h2, figure, .blog-figure, aside, table, .prompt-box, blockquote, pre)";

export function enhanceArticle(article: HTMLElement): () => void {
  const cleanups: (() => void)[] = [];

  if (!matchMedia("(prefers-reduced-motion: reduce)").matches) {
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          entry.target.classList.add("is-in");
          observer.unobserve(entry.target);
        }
      },
      { rootMargin: "0px 0px -8% 0px" },
    );
    for (const block of article.querySelectorAll<HTMLElement>(REVEAL)) {
      // What's already on screen stays put; only what the reader scrolls to moves.
      if (block.getBoundingClientRect().top < window.innerHeight) continue;
      block.classList.add("scroll-reveal");
      observer.observe(block);
    }
    cleanups.push(() => observer.disconnect());
  }

  const dialog = document.createElement("dialog");
  dialog.className = "image-lightbox";
  dialog.setAttribute("aria-label", "Enlarged image");
  dialog.innerHTML =
    '<button type="button" class="lightbox-close" aria-label="Close">×</button><img alt=""><p class="lightbox-caption"></p>';
  document.body.append(dialog);
  const big = dialog.querySelector("img") as HTMLImageElement;
  const caption = dialog.querySelector("p") as HTMLParagraphElement;

  const open = (image: HTMLImageElement) => {
    big.src = image.currentSrc || image.src;
    big.alt = image.alt;
    // Wide pictures stay readable on a phone: they scroll sideways instead of shrinking.
    dialog.classList.toggle("is-wide", image.naturalWidth / Math.max(1, image.naturalHeight) > 1.6);
    caption.textContent = image.closest("figure")?.querySelector("figcaption")?.textContent ?? "";
    dialog.showModal();
  };
  const onDialogClick = (event: MouseEvent) => {
    const target = event.target as Element;
    if (target === dialog || target.closest(".lightbox-close")) dialog.close();
  };
  dialog.addEventListener("click", onDialogClick);

  const images = article.querySelectorAll<HTMLImageElement>(".media-figure img");
  for (const image of images) {
    image.tabIndex = 0;
    image.setAttribute("role", "button");
    image.setAttribute("aria-haspopup", "dialog");
    image.setAttribute("aria-label", `Enlarge image: ${image.alt}`);
  }
  const onClick = (event: MouseEvent) => {
    const image = (event.target as Element).closest<HTMLImageElement>(".media-figure img");
    if (image) open(image);
  };
  const onKey = (event: KeyboardEvent) => {
    const image = (event.target as Element).closest<HTMLImageElement>(".media-figure img");
    if (!image || (event.key !== "Enter" && event.key !== " ")) return;
    event.preventDefault();
    open(image);
  };
  article.addEventListener("click", onClick);
  article.addEventListener("keydown", onKey);
  cleanups.push(() => {
    article.removeEventListener("click", onClick);
    article.removeEventListener("keydown", onKey);
    dialog.removeEventListener("click", onDialogClick);
    dialog.remove();
  });

  return () => {
    for (const cleanup of cleanups) cleanup();
  };
}
