import type { BlogPost, ExperienceItem, GithubProject, SelectedWork } from "../types/portfolio.ts";

// A card on the page, and what the sidebar shows for it on the canvas, where the card's own
// text is too small to read. All of it comes from the content files.

export type Preview = { kind: string; title: string; text: string; rows: { label: string; lines: string[] }[] };
export type Pieces = {
  work: SelectedWork[];
  experience: ExperienceItem[];
  projects: GithubProject[];
  posts: BlogPost[];
};

const has = (text: string, part: string) => text.toLowerCase().includes(part.toLowerCase());

/** The role a piece of work was done in: the one that mentions it, or else its company. */
export function roleOf(work: SelectedWork, experience: ExperienceItem[]) {
  return (
    experience.find((r) => r.highlights.some((h) => has(h, work.name))) ??
    experience.find((r) => r.company.split("/").some((part) => part.trim() && has(work.context, part.trim())))
  );
}

/** What a card's data-card="kind:name" stands for. */
export function preview(id: string, { work, experience, projects, posts }: Pieces): Preview | null {
  const at = id.indexOf(":");
  const kind = id.slice(0, at);
  const name = id.slice(at + 1);
  const rows: Preview["rows"] = [];
  const row = (label: string, ...lines: (string | undefined)[]) => {
    const real = lines.filter((l): l is string => !!l);
    if (real.length) rows.push({ label, lines: real });
  };
  const figures = (metrics: { value: string; label: string }[] = []) => metrics.map((m) => `${m.value} ${m.label}`);

  if (kind === "work") {
    const w = work.find((x) => x.name === name);
    if (!w) return null;
    const role = roleOf(w, experience);
    row("role", role?.role);
    row("when", role?.period);
    row("scale", ...figures(w.metrics));
    row("stack", w.stack.join(", "));
    return { kind: "Selected work", title: w.name, text: w.description, rows };
  }
  if (kind === "role") {
    const r = experience.find((x) => x.company === name);
    if (!r) return null;
    row("role", r.role);
    row("when", r.period);
    row("shipped", ...work.filter((w) => roleOf(w, experience) === r).map((w) => w.name));
    return { kind: "Role", title: r.company, text: r.summary, rows };
  }
  if (kind === "project") {
    const p = projects.find((x) => x.name === name);
    if (!p) return null;
    const about = posts.filter((post) => post.projects.includes(p.name)).length;
    row("built in", p.language);
    row("status", p.updated && /^\d{4}-/.test(p.updated) ? `Updated ${p.updated}` : p.updated);
    row("scale", ...figures(p.metrics));
    row("written", about ? `${about} ${about === 1 ? "post" : "posts"} about it` : undefined);
    return { kind: "Project", title: p.name, text: p.description, rows };
  }
  const post = kind === "post" ? posts.find((x) => x.slug === name) : undefined;
  if (!post) return null;
  row("length", `${post.readingMinutes} min read`);
  row("about", post.projects.join(", "));
  return { kind: "Post", title: post.title, text: post.description, rows };
}
