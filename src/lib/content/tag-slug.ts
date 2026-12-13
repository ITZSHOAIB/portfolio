// A tag as it appears in URLs. On its own so components can use it without
// pulling every post into the browser bundle.
export const tagSlug = (tag: string) =>
  tag
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
