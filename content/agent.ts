import type { AgentContent } from "$lib/types/portfolio";

// The site's agent: a search field whose cursor flies to the answer on the page. It
// searches everything on the home page by itself; `questions` are the suggestions it
// offers first, and `aliases` teach it other words for the same thing. {name} becomes
// your given name.
export const agent: AgentContent = {
  placeholder: "Ask about {name}'s work",
  questions: [
    {
      ask: "Biggest thing he's shipped?",
      icon: "shipped",
      show: { work: "LX Design Studio", label: "LX Design Studio", detail: "20+" },
      answer: "Agentic authoring for LX Design Studio. He took it from idea to a beta with 20+ enterprise customers.",
    },
    {
      ask: "Anything at scale?",
      icon: "scale",
      show: { work: "Vibe Learning Platform", detail: "10M+" },
      answer: "The Vibe Learning engine on Codecademy: 10M+ active learners, shipped within two months.",
    },
    {
      ask: "Open source?",
      icon: "code",
      show: { project: "Rehype Code Group", detail: "weekly downloads" },
      answer: "Rehype Code Group is his most used plugin: {detail} downloads a week (from npm, updated by hand). More public builds sit around it.",
      fallback: "Rehype Code Group is his most used plugin. More public builds sit around it.",
    },
    {
      ask: "How do I reach him?",
      icon: "contact",
      show: { email: true },
      answer: "Copied his email, {email}. Paste it anywhere.",
      fallback: "Email is quickest: {email}.",
    },
  ],
  aliases: {
    led: "lead led leadership",
    leader: "lead leadership",
    manager: "lead leadership",
    mentor: "lead leadership",
    users: "learners customers",
    scale: "learners customers downloads",
    impact: "learners customers teams",
    startup: "idea originated",
    ey: "ernst young",
    tcs: "tata consultancy",
    crypto: "blockchain ethereum",
  },
};
