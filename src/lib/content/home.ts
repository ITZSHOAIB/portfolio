/** How many posts the home page shows; the rest are on /blog. */
export const LATEST_POSTS = 3;

/** The home page's sections, in order; the number keys follow it. */
export const SECTIONS = [
  { id: "work", label: "Selected work" },
  { id: "experience", label: "Experience" },
  { id: "projects", label: "Projects" },
  { id: "skills", label: "Skills" },
  { id: "blog", label: "Blog" },
] as const;
