import type { BlogPost, ExperienceItem, GithubProject } from "../types/portfolio.ts";

// The introduction's text, from content/copy.ts: [words](target) are links to further down the
// page, each with a peek at what is there. A target is a section's id, or a company you worked at.

export type Peek = { title: string; text?: string; pictures: string[] };
export type Piece = { text: string; href?: string; card?: string; peek?: Peek };
type Pieces = { experience: ExperienceItem[]; projects: GithubProject[]; posts: BlogPost[] };

function follow(target: string, { experience, projects, posts }: Pieces): Omit<Piece, "text"> | null {
  if (target === "projects") {
    const shown = projects.filter((p) => p.image).slice(0, 3);
    return { href: "#projects", peek: { title: shown.map((p) => p.name).join(", "), pictures: shown.map((p) => p.image!.src) } };
  }
  if (target === "blog") {
    if (!posts.length) return null;
    const shown = posts.slice(0, 3);
    return { href: "#blog", peek: { title: `Latest: ${shown[0].title}`, pictures: shown.flatMap((p) => p.cover ?? []) } };
  }
  const role = experience.find((r) => r.company === target);
  if (role) return { href: "#experience", card: `role:${role.company}`, peek: { title: `${role.company}, ${role.period}`, text: role.summary, pictures: [] } };
  return ["work", "experience", "skills"].includes(target) ? { href: `#${target}` } : null;
}

/** Text split at its links; one that leads nowhere stays plain text. */
export function linked(text: string, pieces: Pieces): Piece[] {
  return text.split(/(\[[^\]]+\]\([^)]+\))/).filter(Boolean).map((part) => {
    const m = /^\[([^\]]+)\]\(([^)]+)\)$/.exec(part);
    return m ? { text: m[1], ...follow(m[2], pieces) } : { text: part };
  });
}
