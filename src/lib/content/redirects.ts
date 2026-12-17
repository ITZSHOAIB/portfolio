import { blogPosts } from "$lib/content/blog";

// Optional content/redirects.txt: extra "<from> <to> <status>" lines, such as retired pages.
// Lines starting with # are comments.
const extra = Object.values(
  import.meta.glob("/content/redirects.txt", { query: "?raw", import: "default", eager: true }) as Record<string, string>,
)
  .flatMap((text) => text.split("\n"))
  .map((line) => line.trim())
  .filter((line) => line && !line.startsWith("#"));

// Every redirect as a "<from> <to> <status>" line: the extra ones, then each post's
// old slugs (renaming a post file keeps the old URL alive).
export const redirectLines = [
  ...extra,
  ...blogPosts.flatMap((post) =>
    post.aliases.flatMap((alias) => [
      `/blog/${alias} /blog/${post.slug} 301`,
      `/blog/${alias}.md /blog/${post.slug}.md 301`,
    ]),
  ),
];

export const redirects = new Map(
  redirectLines.map((line) => {
    const [from, to, status] = line.split(/\s+/);
    return [from, { to, status: Number(status) || 301 }] as const;
  }),
);
