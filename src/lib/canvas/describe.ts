import { experience } from "$content/experience";
import { githubProjects } from "$content/github-projects";
import { profile } from "$content/profile";
import { selectedWork } from "$content/selected-work";
import { skillGroups } from "$content/skills";
import { blogPosts } from "$lib/content/blog";

// Turns elements on the homepage back into the content they were made from, so the
// canvas can show an element's properties, where it comes from, and what it relates to.

export type Row = { k: string; v: string; ok?: boolean };
export type Description = { kind: string; title: string; rows: Row[]; source: string; note?: string };
export type Relation = { els: Element[]; label: string };

const text = (el: Element | null | undefined) => (el?.textContent ?? "").replace(/\s+/g, " ").trim();
const all = (selector: string) => [...document.querySelectorAll(selector)];
const host = (href: string) => {
    try {
        return new URL(href).hostname.replace(/^www\./, "");
    } catch {
        return href;
    }
};

// Most specific first, so a figure inside a card wins over the card.
const kinds: [string, string][] = [
    ["Figure", "#work dl > div"],
    ["Figure", "#projects a span:has(> strong)"],
    ["Contact", 'a[href^="mailto:"]'],
    ["Highlight", "#experience li"],
    ["Work", "#work article"],
    ["Role", "#experience details"],
    ["Project", "#projects a.rounded-lg"],
    ["Post", ".post-card"],
    ["Skill", "#skills .flex-wrap > span"],
];

export function inspectable(target: EventTarget | null) {
    if (!(target instanceof Element)) return null;
    for (const [, selector] of kinds) {
        const el = target.closest(selector);
        if (el) return el;
    }
    return null;
}

const relatableSelector = "#work article, #experience details, #projects a.rounded-lg, .post-card";
export const relatable = (target: EventTarget | null) =>
    target instanceof Element ? target.closest(relatableSelector) : null;

const workOf = (el: Element) => selectedWork[all("#work article").indexOf(el.closest("#work article")!)];
const roleOf = (el: Element) => experience[all("#experience details").indexOf(el.closest("details")!)];
const projectOf = (el: Element) => {
    const name = text(el.closest("#projects a")?.querySelector("h3"));
    return githubProjects.find((p) => p.name === name);
};
const postOf = (el: Element) => {
    const href = el.querySelector('a[href^="/blog/"]')?.getAttribute("href");
    return blogPosts.find((p) => `/blog/${p.slug}` === href);
};
const worksAt = (company: string, context: string) =>
    company.split(/\s*\/\s*/).some((part) => context.includes(part));
const postCards = () => all(".post-card");

export function describe(el: Element): Description | null {
    if (el.matches("#work dl > div")) {
        const work = workOf(el);
        return {
            kind: "Figure",
            title: `${text(el.querySelector("dd"))} ${text(el.querySelector("dt"))}`,
            rows: [
                { k: "value", v: text(el.querySelector("dd")) },
                { k: "label", v: text(el.querySelector("dt")) },
                { k: "part of", v: work?.name ?? "" },
            ],
            source: "content/selected-work.ts",
            note: "Typed in by hand. Nothing is fetched live.",
        };
    }
    if (el.matches("#projects a span:has(> strong)")) {
        const label = text(el).replace(text(el.querySelector("strong")), "").trim();
        return {
            kind: "Figure",
            title: text(el),
            rows: [
                { k: "value", v: text(el.querySelector("strong")) },
                { k: "measures", v: label.includes("download") ? "npm weekly downloads" : "GitHub stars" },
                { k: "project", v: projectOf(el)?.name ?? "" },
            ],
            source: "content/github-projects.ts",
            note: "Copied from npm or GitHub by hand, so it can lag behind.",
        };
    }
    if (el.matches('a[href^="mailto:"]')) {
        return {
            kind: "Contact",
            title: "Email",
            rows: [
                { k: "address", v: profile.email },
                { k: "opens", v: "your mail app" },
            ],
            source: "content/profile.ts",
        };
    }
    if (el.matches("#experience li")) {
        const role = roleOf(el);
        return {
            kind: "Highlight",
            title: text(el).length > 70 ? `${text(el).slice(0, 69)}…` : text(el),
            rows: [
                { k: "role", v: role?.role ?? "" },
                { k: "company", v: role?.company ?? "" },
                { k: "period", v: role?.period ?? "" },
            ],
            source: "content/experience.ts",
        };
    }
    if (el.matches("#work article")) {
        const work = workOf(el);
        if (!work) return null;
        const role = experience.find((r) => worksAt(r.company, work.context));
        return {
            kind: "Work",
            title: work.name,
            rows: [
                { k: "context", v: work.context },
                ...work.metrics.map((m) => ({ k: "figure", v: `${m.value} ${m.label}` })),
                { k: "stack", v: work.stack.join(", ") },
                ...(role ? [{ k: "built at", v: role.company }] : []),
                ...(work.href ? [{ k: "link", v: host(work.href) }] : []),
            ],
            source: "content/selected-work.ts",
        };
    }
    if (el.matches("#experience details")) {
        const role = roleOf(el);
        if (!role) return null;
        const works = selectedWork.filter((w) => worksAt(role.company, w.context));
        return {
            kind: "Role",
            title: role.company,
            rows: [
                { k: "role", v: role.role },
                { k: "period", v: role.period },
                { k: "highlights", v: String(role.highlights.length) },
                { k: "stack", v: `${role.stack.length} tools` },
                ...(works.length ? [{ k: "selected work", v: String(works.length) }] : []),
            ],
            source: "content/experience.ts",
        };
    }
    if (el.matches("#projects a.rounded-lg")) {
        const project = projectOf(el);
        if (!project) return null;
        const posts = blogPosts.filter((p) => p.projects.includes(project.name));
        return {
            kind: "Project",
            title: project.name,
            rows: [
                ...(project.language ? [{ k: "language", v: project.language }] : []),
                ...(project.updated ? [{ k: "status", v: project.updated, ok: project.updated === "Active" }] : []),
                ...(project.metrics ?? []).map((m) => ({ k: "figure", v: `${m.value} ${m.label}` })),
                { k: "topics", v: project.topics.join(", ") },
                ...(posts.length ? [{ k: "posts", v: `${posts.length} written about it` }] : []),
                { k: "link", v: host(project.href) },
            ],
            source: "content/github-projects.ts",
        };
    }
    if (el.matches(".post-card")) {
        const post = postOf(el);
        if (!post) return null;
        return {
            kind: "Post",
            title: post.title,
            rows: [
                { k: "published", v: post.published },
                { k: "reading", v: `${post.readingMinutes} min` },
                { k: "tags", v: post.tags.join(", ") },
                ...(post.projects.length ? [{ k: "about", v: post.projects.join(", ") }] : []),
            ],
            source: `content/posts/${post.slug}.md`,
        };
    }
    if (el.matches("#skills .flex-wrap > span")) {
        const name = text(el);
        const group = skillGroups.find((g) => g.featured.includes(name) || g.more.includes(name));
        return {
            kind: "Skill",
            title: name,
            rows: [
                ...(group ? [{ k: "group", v: group.title }] : []),
                { k: "listed as", v: group?.featured.includes(name) ? "featured" : "more" },
            ],
            source: "content/skills.ts",
        };
    }
    return null;
}

// What an element is connected to elsewhere on the page, from the content itself: work and
// the role it was built in, and projects and the posts tagged with them.
export function related(el: Element): Relation | null {
    if (el.matches("#work article")) {
        const work = workOf(el);
        const index = experience.findIndex((r) => work && worksAt(r.company, work.context));
        const role = all("#experience details")[index];
        return role ? { els: [role], label: `Built at ${experience[index].company}` } : null;
    }
    if (el.matches("#experience details")) {
        const role = roleOf(el);
        const works = all("#work article").filter((_, i) => role && worksAt(role.company, selectedWork[i]?.context ?? ""));
        return works.length ? { els: works, label: `${works.length} selected works from this role` } : null;
    }
    if (el.matches("#projects a.rounded-lg")) {
        const project = projectOf(el);
        const cards = postCards().filter((card) => project && postOf(card)?.projects.includes(project.name));
        return cards.length ? { els: cards, label: `Written about in ${cards.length === 1 ? "a post" : `${cards.length} posts`}` } : null;
    }
    if (el.matches(".post-card")) {
        const post = postOf(el);
        const cards = all("#projects a.rounded-lg").filter((card) => post?.projects.includes(projectOf(card)?.name ?? ""));
        return cards.length ? { els: cards, label: `About ${post!.projects.join(" and ")}` } : null;
    }
    return null;
}
