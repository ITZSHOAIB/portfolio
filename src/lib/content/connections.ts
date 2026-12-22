import type { BlogPost, ExperienceItem, GithubProject, SelectedWork } from "../types/portfolio.ts";

// What the sidebar says about a selected card: not the card's own text, but how it connects
// to the rest of the page. All of it is worked out from the content files.

export type Card = { kind: "work" | "project"; title: string } | { kind: "role"; title: string };
/** Somewhere to go: a card on the page (`why` is said on arrival) or a link. */
export type Place = { text: string; card?: Card; why?: string; href?: string };
export type Inspection = {
  card: Card;
  /** "Selected work", "Role"… */
  kind: string;
  title: string;
  rows: { label: string; places: Place[] }[];
  /** Tools this shares with other cards, most shared first. */
  shared: { tool: string; places: Place[] }[];
};
export type Pieces = {
  work: SelectedWork[];
  experience: ExperienceItem[];
  projects: GithubProject[];
  posts: BlogPost[];
};

export const cardId = (card: Card) => `${card.kind}:${card.title}`;
export function parseCard(id: string | null | undefined): Card | null {
  const at = id?.indexOf(":") ?? -1;
  const kind = id?.slice(0, at);
  return kind === "work" || kind === "project" || kind === "role" ? { kind, title: id!.slice(at + 1) } : null;
}

const has = (text: string, part: string) => text.toLowerCase().includes(part.toLowerCase());

/** The role a piece of work was done in: the one that mentions it, or else its company. */
export function roleOf(work: SelectedWork, experience: ExperienceItem[]) {
  return (
    experience.find((r) => r.highlights.some((h) => has(h, work.name))) ??
    experience.find((r) => r.company.split("/").some((part) => part.trim() && has(work.context, part.trim())))
  );
}

export function inspect(card: Card, { work, experience, projects, posts }: Pieces): Inspection | null {
  const everything: { card: Card; tools: string[] }[] = [
    ...work.map((w) => ({ card: { kind: "work" as const, title: w.name }, tools: w.stack })),
    ...experience.map((r) => ({ card: { kind: "role" as const, title: r.company }, tools: r.stack })),
    ...projects.map((p) => ({
      card: { kind: "project" as const, title: p.name },
      tools: [...(p.language ? [p.language] : []), ...p.topics],
    })),
  ];
  const self = everything.find((e) => cardId(e.card) === cardId(card));
  if (!self) return null;

  const shared = self.tools
    .map((tool) => ({
      tool,
      places: everything
        .filter((e) => e !== self && e.tools.some((t) => t.toLowerCase() === tool.toLowerCase()))
        .map((e): Place => ({ text: e.card.title, card: e.card, why: `Also uses ${tool}.` })),
    }))
    .filter((s) => s.places.length)
    .sort((a, b) => b.places.length - a.places.length)
    .slice(0, 6);

  const rows: Inspection["rows"] = [];
  const row = (label: string, places: (Place | undefined | false)[]) => {
    const real = places.filter((p): p is Place => !!p);
    if (real.length) rows.push({ label, places: real });
  };
  const figures = (metrics?: { value: string; label: string }[]) =>
    metrics?.map((m) => ({ text: `${m.value} ${m.label}` })) ?? [];

  if (card.kind === "work") {
    const w = work.find((x) => x.name === card.title)!;
    const role = roleOf(w, experience);
    row("role", [role && { text: role.role, card: { kind: "role", title: role.company }, why: `${w.name} was built in this role.` }]);
    row("when", [role && { text: role.period }]);
    row("scale", figures(w.metrics));
    row("read", [!!w.href && { text: w.hrefLabel ?? "Learn more", href: w.href }]);
    return { card, kind: "Selected work", title: w.name, rows, shared };
  }
  if (card.kind === "role") {
    const r = experience.find((x) => x.company === card.title)!;
    row("role", [{ text: r.role }]);
    row("when", [{ text: r.period }]);
    row(
      "shipped",
      work
        .filter((w) => roleOf(w, experience) === r)
        .map((w) => ({ text: w.name, card: { kind: "work", title: w.name }, why: `Shipped at ${r.company}.` })),
    );
    return { card, kind: "Role", title: r.company, rows, shared };
  }
  const p = projects.find((x) => x.name === card.title)!;
  row("built in", [!!p.language && { text: p.language }]);
  row("status", [!!p.updated && { text: /^\d{4}-/.test(p.updated) ? `Updated ${p.updated}` : p.updated }]);
  row("scale", figures(p.metrics));
  const about = posts.filter((post) => post.projects.includes(p.name));
  row("written", [
    ...about.slice(0, 3).map((post) => ({ text: post.title, href: `/blog/${post.slug}` })),
    about.length > 3 && { text: about.length === 4 ? "1 more post" : `${about.length - 3} more posts`, href: "/blog" },
  ]);
  row("open", [{ text: p.href.includes("github.com") ? "GitHub" : p.href.replace(/^https?:\/\/|\/$/g, ""), href: p.href }]);
  return { card, kind: "Project", title: p.name, rows, shared };
}
