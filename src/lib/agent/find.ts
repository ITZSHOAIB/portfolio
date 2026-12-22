// The agent's search: BM25 over everything on the home page, in the reader's browser. No
// model and no request, so an answer is always something already written on the page, and
// "not found" is a real result. Pure functions, tested in scripts/test/find.test.ts.
import type {
  BlogPost,
  ExperienceItem,
  GithubProject,
  SelectedWork,
  SkillGroup,
} from "../types/portfolio.ts";

/** Where a passage lives on the page, for the cursor to go to. */
export type Target =
  | { kind: "work"; title: string }
  | { kind: "project"; title: string }
  | { kind: "group"; title: string }
  | { kind: "skill"; name: string }
  | { kind: "role"; company: string }
  | { kind: "highlight"; company: string; index: number }
  | { kind: "post"; slug: string; onPage: boolean };

export type Passage = {
  title: string;
  /** The section it belongs to, as the reader knows it. */
  section: string;
  text: string;
  /** Stack, topics and figures: searched too, and quoted when nothing in the text matched. */
  keywords: string;
  target: Target;
};

export type Hit = {
  passage: Passage;
  /** Stems to light up in the passage's text. */
  stems: Set<string>;
  score: number;
};

export type Found = {
  hits: Hit[];
  /** Words in the question that appear nowhere on the page. */
  missing: string[];
};

export type Content = {
  work: SelectedWork[];
  experience: ExperienceItem[];
  projects: GithubProject[];
  skillGroups: SkillGroup[];
  posts: BlogPost[];
  /** How many posts the home page shows; the rest open on their own page. */
  postsOnPage: number;
};

// "Feb 2020 - Aug 2022" also answers a question about 2021.
function yearsOf(period: string) {
  const [from, to = from] = (period.match(/\d{4}|present/gi) ?? []).map((y) =>
    /present/i.test(y) ? new Date().getFullYear() : Number(y),
  );
  if (!from || to < from || to - from > 60) return [];
  return Array.from({ length: to - from + 1 }, (_, i) => String(from + i));
}

export function passagesOf(content: Content): Passage[] {
  const skills = [...new Set(content.skillGroups.flatMap((g) => [...g.featured, ...g.more]))];
  return [
    ...content.work.map((item) => ({
      title: item.name,
      section: "Selected work",
      text: item.description,
      keywords: [item.context, ...item.stack, ...item.metrics.map((m) => `${m.value} ${m.label}`)].join(", "),
      target: { kind: "work" as const, title: item.name },
    })),
    ...content.experience.flatMap((item) => [
      {
        title: `${item.company} · ${item.role}`,
        section: "Experience",
        text: item.summary,
        keywords: [item.period, ...yearsOf(item.period), ...item.stack].join(", "),
        target: { kind: "role" as const, company: item.company },
      },
      ...item.highlights.map((text, index) => ({
        title: item.company,
        section: "Experience",
        text,
        keywords: "",
        target: { kind: "highlight" as const, company: item.company, index },
      })),
    ]),
    ...content.projects.map((item) => ({
      title: item.name,
      section: "Projects",
      text: item.description,
      keywords: [item.language ?? "", ...item.topics, ...(item.metrics ?? []).map((m) => `${m.value} ${m.label}`)].join(", "),
      target: { kind: "project" as const, title: item.name },
    })),
    ...content.skillGroups.map((group) => ({
      title: group.title,
      section: "Skills",
      text: "",
      keywords: "",
      target: { kind: "group" as const, title: group.title },
    })),
    ...skills.map((name) => {
      const used = content.experience.filter((item) =>
        item.stack.some((s) => s.toLowerCase() === name.toLowerCase()),
      );
      return {
        title: name,
        section: "Skills",
        text: used.length ? `In the stack at ${used.map((item) => item.company).join(" and ")}.` : "",
        keywords: "",
        target: { kind: "skill" as const, name },
      };
    }),
    ...content.posts.map((post, i) => ({
      title: post.title,
      section: "Blog",
      text: post.description,
      keywords: post.tags.join(", "),
      target: { kind: "post" as const, slug: post.slug, onPage: i < content.postsOnPage },
    })),
  ];
}

// Work and what shipped are the evidence; a skill's name or a post is a weaker proof.
const WEIGHT: Record<Target["kind"], number> = {
  work: 1.35,
  highlight: 1.05,
  project: 1.05,
  role: 0.9,
  group: 0.9,
  post: 0.5,
  skill: 0.55,
};

type Token = { raw: string; start: number; end: number };

function tokens(text: string): Token[] {
  return [...text.toLowerCase().matchAll(/[a-z0-9][a-z0-9.+#]*/g)].map((m) => {
    const word = m[0].replace(/\.+$/, "");
    // "Node.js" and "nodejs" are the same word.
    return { raw: word.replaceAll(".", ""), start: m.index, end: m.index + word.length };
  });
}

// Enough stemming for "test", "tests", "tested" and "testing" to meet.
export function stem(word: string) {
  let s = word;
  if (s.length > 4 && s.endsWith("ies")) s = `${s.slice(0, -3)}y`;
  else if (s.length > 3 && s.endsWith("s") && !s.endsWith("ss")) s = s.slice(0, -1);
  if (s.length > 5 && s.endsWith("ing")) s = s.slice(0, -3);
  else if (s.length > 4 && s.endsWith("ed")) s = s.slice(0, -2);
  if (s.length > 4 && s.endsWith("e")) s = s.slice(0, -1);
  if (s.length > 3 && s.at(-1) === s.at(-2) && !/[ls]/.test(s.at(-1)!)) s = s.slice(0, -1);
  return s;
}

// The words of a question that carry no meaning here.
const STOP = new Set(
  `a about an and any anything are as at be been by can could did do does done ever experience experienced
   for from give had has have he her him his how i in into is it its know knows let like many me much my of on or
   our she should show skill skills some something tell than that the their them there these they this to us use
   used uses using was we were what whats when where which who why will with work worked working works would you your`.split(/\s+/),
);

// Other names people type for the same thing. Site-specific ones go in content/agent.ts.
const ALIASES: Record<string, string> = {
  a11y: "accessible accessibility",
  auth: "authentication",
  db: "database postgresql mongodb",
  database: "postgresql mongodb redis",
  databases: "postgresql mongodb redis",
  eval: "evaluations",
  evals: "evaluations",
  go: "golang",
  js: "javascript",
  k8s: "kubernetes",
  mongo: "mongodb",
  oss: "public",
  postgres: "postgresql",
  py: "python",
  ror: "rails",
  tdd: "test",
  ts: "typescript",
  web3: "ethereum solidity",
};

// One typo away: a letter added, dropped, changed, or two swapped.
function near(a: string, b: string) {
  if (Math.abs(a.length - b.length) > 1 || a[0] !== b[0]) return false;
  let i = 0;
  while (i < a.length && a[i] === b[i]) i++;
  const restA = a.slice(i);
  const restB = b.slice(i);
  return (
    restA.slice(1) === restB ||
    restA === restB.slice(1) ||
    restA.slice(1) === restB.slice(1) ||
    (restA[0] === restB[1] && restA[1] === restB[0] && restA.slice(2) === restB.slice(2))
  );
}

const K1 = 1.2;
const B = 0.6;

export function createFinder(passages: Passage[], options: { aliases?: Record<string, string>; ignore?: string[]; weight?: Partial<typeof WEIGHT> } = {}) {
  const weight = { ...WEIGHT, ...options.weight };
  const aliases = { ...ALIASES, ...options.aliases };
  const stop = new Set([...STOP, ...(options.ignore ?? []).flatMap((w) => tokens(w).map((t) => t.raw))]);
  const words = new Map<string, string>(); // every word on the page → its stem
  const df = new Map<string, number>();
  const docs = passages.map((passage) => {
    const tf = new Map<string, number>();
    let length = 0;
    // A bullet's title is only its company, and a skill's text only lists employers: both are
    // shown, but asking for the company should find the role.
    const { kind } = passage.target;
    const fields = [
      [kind === "highlight" ? "" : passage.title, 3],
      [passage.keywords, 1],
      [kind === "skill" ? "" : passage.text, 1.5],
    ] as const;
    for (const [text, weight] of fields) {
      for (const { raw } of tokens(text)) {
        const s = stem(raw);
        words.set(raw, s);
        tf.set(s, (tf.get(s) ?? 0) + weight);
        length++;
      }
    }
    for (const s of tf.keys()) df.set(s, (df.get(s) ?? 0) + 1);
    return { passage, tf, length };
  });
  const average = docs.reduce((n, d) => n + d.length, 0) / Math.max(1, docs.length);
  const idf = (s: string) => Math.log(1 + (docs.length - (df.get(s) ?? 0) + 0.5) / ((df.get(s) ?? 0) + 0.5));

  // Every word on the page that one typed word can mean, and how sure that is.
  function meanings(raw: string) {
    const out = new Map<string, number>();
    const add = (s: string, sure: number) => {
      if (df.has(s)) out.set(s, Math.max(sure, out.get(s) ?? 0));
    };
    add(stem(raw), 1);
    if (Object.hasOwn(aliases, raw)) for (const t of tokens(aliases[raw])) add(stem(t.raw), 0.9);
    // Still typing: only until the word itself exists, or "agent" would light up "Agentor".
    if (!out.size && raw.length >= 3) for (const [word, s] of words) if (word.startsWith(raw)) add(s, 0.6);
    if (!out.size && raw.length >= 5) for (const [word, s] of words) if (near(raw, word)) add(s, 0.5);
    return out;
  }

  function find(question: string, limit = 5): Found {
    // "next js" and "node js" are one word here.
    const typed = [...new Set(tokens(question.replace(/([a-z]{3,}) js\b/gi, "$1js")).map((t) => t.raw))];
    const terms = typed
      .filter((raw) => !stop.has(raw) && (raw.length > 1 || /\d/.test(raw)))
      .map((raw) => ({ raw, means: meanings(raw) }));
    if (!terms.length) return { hits: [], missing: [] };

    // How much of the question a passage must cover, by how telling each word is. Words found
    // nowhere are reported as missing instead, so "kubernetes and rust" still finds one.
    const value = terms.map(({ means }) => (means.size ? Math.max(...[...means.keys()].map(idf)) : 0));
    const total = value.reduce((a, b) => a + b, 0);
    if (!total) return { hits: [], missing: terms.map(({ raw }) => raw) };

    const scored = docs.flatMap(({ passage, tf, length }) => {
      let score = 0;
      let covered = 0;
      const stems = new Set<string>();
      terms.forEach(({ means }, i) => {
        let best = 0;
        for (const [s, sure] of means) {
          const n = tf.get(s);
          if (!n) continue;
          stems.add(s);
          best = Math.max(best, (sure * idf(s) * n * (K1 + 1)) / (n + K1 * (1 - B + (B * length) / average)));
        }
        if (best) covered += value[i];
        score += best;
      });
      const share = covered / total;
      return share >= 0.4 ? [{ passage, stems, score: score * share * weight[passage.target.kind] }] : [];
    });
    scored.sort((a, b) => b.score - a.score);
    const floor = (scored[0]?.score ?? 0) * 0.3;
    return {
      hits: scored.filter((hit) => hit.score >= floor).slice(0, limit),
      missing: terms.filter(({ means }) => !means.size).map(({ raw }) => raw),
    };
  }

  return { find, size: passages.length };
}

/** Where the matched words sit in a piece of text, as [start, end) pairs. */
export function marksIn(text: string, stems: Set<string>): [number, number][] {
  return tokens(text).flatMap((t) => (stems.has(stem(t.raw)) ? [[t.start, t.end] as [number, number]] : []));
}

/** What to quote for a result: its text, or its stack and topics when only those matched. */
export function quotable({ passage, stems }: Hit) {
  return !marksIn(passage.text, stems).length && marksIn(passage.keywords, stems).length ? passage.keywords : passage.text;
}

/** A short cut of the text around its first match, in pieces, with the matches flagged. */
export function snippet(text: string, stems: Set<string>, max = 96): { text: string; hit: boolean }[] {
  const first = marksIn(text, stems)[0]?.[0] ?? 0;
  let from = 0;
  // Results show one line, so the first match sits near its start.
  if (text.length > max && first > 28) from = text.indexOf(" ", first - 22) + 1;
  let to = Math.min(text.length, from + max);
  if (to < text.length) to = Math.max(from + 1, text.lastIndexOf(" ", to));
  const cut = text.slice(from, to);
  const out: { text: string; hit: boolean }[] = [];
  let at = 0;
  if (from) out.push({ text: "…", hit: false });
  for (const [a, b] of marksIn(cut, stems)) {
    if (a > at) out.push({ text: cut.slice(at, a), hit: false });
    out.push({ text: cut.slice(a, b), hit: true });
    at = b;
  }
  if (at < cut.length) out.push({ text: cut.slice(at), hit: false });
  if (to < text.length) out.push({ text: "…", hit: false });
  return out;
}
