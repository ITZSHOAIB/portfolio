import type { AgentContent } from "$lib/types/portfolio";

// The site's agent: a search field whose cursor flies to the answer on the page. It
// searches everything on the home page by itself; `questions` are the suggestions it
// offers first, and `aliases` teach it other words for the same thing. {name} becomes
// your given name.
// Each question points at a card by its name, so update them when you change your cards.
export const agent: AgentContent = {
  placeholder: "Ask about {name}'s work",
  questions: [
    {
      ask: "Biggest thing {name} has shipped?",
      show: { work: "A deploy pipeline", label: "Deploy pipeline", detail: "40+" },
      answer: "A deploy pipeline every team uses: 40+ services on it, 12 minutes from commit to production.",
    },
    {
      ask: "Anything at scale?",
      show: { work: "Idempotent payments API", detail: "double charges" },
      answer: "The payments API: millions of requests a day, with {detail} double charges in production.",
      fallback: "The payments API: millions of requests a day, built to be retry-safe.",
    },
    {
      ask: "Open source?",
      show: { project: "Sample Project" },
      answer: "Sample Project, a tool that turns a folder of notes into a searchable index.",
    },
    {
      ask: "How do I reach {name}?",
      show: { email: true },
      answer: "Copied the email, {email}. Paste it anywhere.",
      fallback: "Email is quickest: {email}.",
    },
  ],
  aliases: {
    users: "customers",
    scale: "requests",
  },
};
