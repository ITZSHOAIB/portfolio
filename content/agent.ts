import type { AgentContent } from "$lib/types/portfolio";

// The site's agent: a cursor that rests on the "Ask the agent" button and answers a few
// fixed questions by pointing at the answer on the page. {name} becomes your given name.
export const agent: AgentContent = {
  greeting: "Hi, I'm {name}'s agent. Ask me where anything is.",
  questions: [
    {
      ask: "Biggest thing he's shipped?",
      show: { work: "LX Design Studio", label: "LX Design Studio", detail: "20+" },
      answer: "Agentic authoring for LX Design Studio. He took it from idea to a beta with 20+ enterprise customers.",
    },
    {
      ask: "Anything at scale?",
      show: { work: "Vibe Learning Platform", detail: "10M+" },
      answer: "The Vibe Learning engine on Codecademy: 10M+ active learners, shipped within two months.",
    },
    {
      ask: "Open source?",
      show: { project: "Rehype Code Group", detail: "weekly downloads" },
      answer: "Rehype Code Group is his most used plugin: {detail} downloads a week (from npm, updated by hand). More public builds sit around it.",
      fallback: "Rehype Code Group is his most used plugin. More public builds sit around it.",
    },
    {
      ask: "How do I reach him?",
      show: { email: true },
      answer: "Copied his email, {email}. Paste it anywhere.",
      fallback: "Email is quickest: {email}.",
    },
  ],
  notes: {
    experience: "Newest role first. Open a role for the details.",
    projects: "The things he builds in public.",
    blog: "He writes about what he learns shipping agents.",
  },
};
