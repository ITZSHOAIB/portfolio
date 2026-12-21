import type { AgentContent } from "$lib/types/portfolio";

// The site's agent: a cursor that rests on the "Ask the agent" button and answers a few
// fixed questions by pointing at the answer on the page. {name} becomes your given name.
// Each question points at a card by its name, so update them when you change your cards.
export const agent: AgentContent = {
  greeting: "Hi, I'm {name}'s agent. Ask me where anything is.",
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
  notes: {
    experience: "Newest role first. Open a role for the details.",
    projects: "Things {name} has built in the open.",
  },
};
