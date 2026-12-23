export type Link = {
  label: string;
  href: string;
};

export type ProfileLink = Link & {
  username: string;
};

export type Profile = {
  name: string;
  givenName: string;
  familyName: string;
  domain: string;
  role: string;
  company: string;
  /** Shown in place of `company` in the sidebar. One-colour SVGs, drawn in the text colour. */
  logos?: { name: string; src: string; width: number; height: number }[];
  /** Shown in the hero and the MCP summary; leave out to hide it. */
  location?: string;
  email: string;
  focus: string;
  current: string;
  previous: string;
  /** One sentence about what the owner writes about; ends the author note under posts. */
  writing: string;
  links: ProfileLink[];
};

export type GithubProject = {
  name: string;
  description: string;
  href: string;
  /** Slug of a page in content/projects; the card links there instead of `href`. */
  page?: string;
  /** Leave out to hide the language badge. */
  language?: string;
  /** A date (2026-01-31) or a short label such as "Active"; leave out to hide it. */
  updated?: string;
  /** Leave out if you do not want a star count. */
  stars?: number | string;
  topics: string[];
  metrics?: {
    value: string;
    label: string;
    icon: "downloads" | "stars";
  }[];
  image?: {
    src: string;
    alt: string;
    width: number;
    height: number;
  };
};

export type ExperienceItem = {
  role: string;
  company: string;
  period: string;
  stack: string[];
  summary: string;
  highlights: string[];
  links: Link[];
};

export type SelectedWork = {
  name: string;
  context: string;
  description: string;
  metrics: { value: string; label: string }[];
  stack: string[];
  href?: string;
  hrefLabel?: string;
};

export type SkillGroup = {
  title: string;
  featured: string[];
  more: string[];
};

export type BlogPost = {
  title: string;
  description: string;
  slug: string;
  published: string;
  updated?: string;
  tags: string[];
  /** Names of githubProjects the post relates to. */
  projects: string[];
  /** Thumbnail path under content/public/, shown on the blog list card only. */
  cover?: string;
  /** Animated version of the cover for the cards; `cover` is still used for link previews and reduced motion. */
  coverAnimated?: string;
  /** Smaller copy of the cover, about 960px wide, which the cards load instead of it. */
  coverCard?: string;
  /** Former slugs. /blog/<alias> redirects permanently to the post (see /_redirects). */
  aliases: string[];
  readingMinutes: number;
};

export type SkillSummary = {
  groups: SkillGroup[];
  primary: string[];
  secondary: string[];
  total: number;
};

// The site's agent: a second cursor that finds what the reader asks for and shows it on
// the page. In every string, {name} becomes your given name.
export type AgentQuestion = {
  /** A suggested question in the command bar. */
  ask: string;
  /** The small picture beside it. */
  icon?: "shipped" | "scale" | "code" | "contact";
  /** What it points at: a selected-work card or a project card (by its name, or part of
   * it), or your email link, which it also copies. */
  show:
    | { work: string; label?: string; detail?: string }
    | { project: string; label?: string; detail?: string }
    | { email: true };
  /** What it says. {detail} becomes the figure it read off the card (the text after
   * `detail`), {email} your address. */
  answer: string;
  /** Said instead when the figure is missing or the clipboard is blocked. */
  fallback?: string;
};

export type AgentContent = {
  /** The words in the empty search field. */
  placeholder: string;
  questions: AgentQuestion[];
  /** Other words people type for things on your page, as { typed: "words on the page" }. */
  aliases?: Record<string, string>;
};
