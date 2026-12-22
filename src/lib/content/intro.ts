import type { BlogPost, ExperienceItem, GithubProject, SelectedWork } from "../types/portfolio.ts";

// The introduction's text, from content/copy.ts: [words](target) are links to further down the
// page, each with a peek at what is there. A target is a section's id, `scale` (the work's
// figures), or a company you worked at. A company can name a drawing after a bar: `| blocks`.

/** Drawn in doodles/peeks.ts. */
export type Drawing = "agents" | "crowd" | "blocks";
export type Peek = { title?: string; text?: string; figures?: { value: string; label: string }[]; pictures: string[]; drawing?: Drawing };
export type Piece = { text: string; href?: string; card?: string; peek?: Peek };
type Pieces = { work: SelectedWork[]; experience: ExperienceItem[]; projects: GithubProject[]; posts: BlogPost[] };

function follow(to: string, { work, experience, projects, posts }: Pieces): Omit<Piece, "text"> | null {
  const [target, drawing] = to.split("|").map((s) => s.trim());
  if (target === "projects") {
    const shown = projects.filter((p) => p.image).slice(0, 3);
    return { href: "#projects", peek: { title: shown.map((p) => p.name).join(", "), pictures: shown.map((p) => p.image!.src) } };
  }
  if (target === "blog") {
    if (!posts.length) return null;
    const shown = posts.slice(0, 3);
    return { href: "#blog", peek: { title: `Latest: ${shown[0].title}`, pictures: shown.flatMap((p) => p.cover ?? []) } };
  }
  if (target === "work") return { href: "#work", peek: { text: work.map((w) => w.name).join(", "), pictures: [], drawing: "agents" } };
  if (target === "scale") {
    // The leading figure of the first two: later ones need their card to make sense.
    return { href: "#work", peek: { figures: work.flatMap((w) => w.metrics.slice(0, 1)).slice(0, 2), pictures: [], drawing: "crowd" } };
  }
  const role = experience.find((r) => r.company === target);
  if (role) return { href: "#experience", card: `role:${role.company}`, peek: { title: `${role.company}, ${role.period}`, text: role.summary, pictures: [], drawing: drawing === "blocks" ? drawing : undefined } };
  return ["experience", "skills"].includes(target) ? { href: `#${target}` } : null;
}

/** Text split at its links; one that leads nowhere stays plain text. */
export function linked(text: string, pieces: Pieces): Piece[] {
  return text.split(/(\[[^\]]+\]\([^)]+\))/).filter(Boolean).map((part) => {
    const m = /^\[([^\]]+)\]\(([^)]+)\)$/.exec(part);
    return m ? { text: m[1], ...follow(m[2], pieces) } : { text: part };
  });
}
