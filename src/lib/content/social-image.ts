import type { BlogPost } from "$lib/types/portfolio";

// The link-preview image. A JPEG cover is already a finished 1200x630 card, so it is
// shared as is: the og.png copy of it is a lossless PNG several times larger, and
// WhatsApp and some other apps drop previews over about 300 KB.
export const socialImagePath = (post: Pick<BlogPost, "slug" | "cover">) =>
  post.cover && /\.jpe?g$/i.test(post.cover) ? post.cover : `/blog/${post.slug}/og.png`;
