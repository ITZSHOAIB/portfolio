import type { AgentContent, AgentQuestion } from "$lib/types/portfolio";
import type { Hit } from "$lib/agent/find";

// What the command bar offers besides search results, on the home page and everywhere else.

export type Command = {
  id: string;
  label: string;
  /** Extra words that bring it up while typing. */
  words?: string;
  meta?: string;
  icon?: "file" | "ai" | "section" | "canvas" | "keys" | NonNullable<AgentQuestion["icon"]>;
  /** The single key that does the same. */
  keys?: string;
  /** Only brought up by typing, not suggested. */
  quiet?: boolean;
  run: () => void;
};

/** {name} is the owner's given name everywhere. */
export const fill = (text: string, name: string, values: Record<string, string> = {}) =>
  text.replace(/\{(\w+)\}/g, (all, key: string) => (key === "name" ? name : (values[key] ?? all)));

export const questionCommands = (content: AgentContent, name: string, run: (q: AgentQuestion, index: number) => void): Command[] =>
  content.questions.map((q, i) => ({
    id: `q${i}`,
    label: fill(q.ask, name),
    icon: q.icon,
    words: "email" in q.show ? "contact email mail hire hiring reach message touch available copy" : "",
    run: () => run(q, i),
  }));

export const linkCommands = (name: string, onAskAi?: () => void): Command[] => [
  {
    id: "resume",
    label: "Open the resume",
    words: "cv pdf download",
    meta: "pdf",
    icon: "file",
    run: () => window.open("/resume.pdf", "_blank", "noopener"),
  },
  ...(onAskAi ? [{ id: "ai", label: `Ask Claude or ChatGPT about ${name}`, words: "ai gemini", icon: "ai" as const, run: onAskAi }] : []),
];

export const sectionCommands = (sections: { id: string; label: string }[], go: (id: string) => void): Command[] =>
  sections.map(({ id, label }, i) => ({
    id: `go-${id}`,
    label,
    words: id,
    meta: "section",
    icon: "section",
    keys: String(i + 1),
    quiet: true,
    run: () => go(id),
  }));

export const helpCommand = (run: () => void): Command => ({
  id: "keys",
  label: "Keyboard shortcuts",
  words: "keys hotkeys",
  icon: "keys",
  keys: "?",
  // Not worth a line where there is no keyboard.
  quiet: matchMedia("(hover: none)").matches,
  run,
});

// Something picked on another page, for the home page to show once it is open.
export type Errand = { question: number } | { hits: Hit[]; index: number; asked: { question: string; missing: string[] } };
let errand: Errand | undefined;
export const leave = (e: Errand) => (errand = e);
export function pickUp() {
  const e = errand;
  errand = undefined;
  return e;
}
