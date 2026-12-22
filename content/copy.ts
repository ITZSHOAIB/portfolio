// Headlines and short descriptions that frame each section. They say what your
// work is about, so write them in your own voice. `mark` is the part of the title that
// carries its claim (a word or a short phrase, exactly as written in the title); it gets a
// highlighter swipe. `note` is a short handwritten note beside the section label that
// backs the claim up (lowercase reads best). Delete either to leave it out.
export const copy = {
  // Opens the page, in your own voice: `lead` says what you do, `more` adds a line or two about
  // you. {name} becomes your first name, and *words between stars* in `lead` are handwritten
  // (two or three are plenty). [Words](target) link down the page and show a peek of
  // what is there: a target is projects, blog, work, scale (your
  // work's figures), experience, skills, or a company from
  // experience.ts (add `| blocks` for a drawing of linked blocks). Delete `more`, or the whole intro, to leave it out.
  intro: {
    lead: "*Hi,* I'm {name}. I build [AI agents](work) and *scalable* software that [customers](scale) *rely on.*",
    more: "Before agents, I built [enterprise blockchain products](Ernst & Young GDS | blocks) at EY. Outside my day job, I make [open-source tools](projects) and [write about what I learn](blog) shipping agents.",
  },
  selectedWork: {
    title: "AI products shipped to production.",
    mark: "production.",
    description:
      "The agentic systems behind my day job: what they do and the scale they run at.",
  },
  experience: {
    title: "Shipping software since 2020.",
    mark: "since 2020.",
    description: "What shipped in each role, with the scale it reached.",
    note: "newest first",
  },
  projects: {
    title: "Side projects people actually use.",
    mark: "actually use.",
    description:
      "Libraries, agent kits, and apps I build and maintain in public, with the numbers to show for it.",
    note: "all built in public",
  },
  skills: {
    title: "AI agents first, and the full stack behind them.",
    mark: "AI agents first",
    description:
      "Six areas, from agent frameworks down to the platforms and backends they run on.",
    note: "the daily toolbox",
  },
  // The title of /blog; *words between stars* are handwritten. Delete it for a plain "Blog".
  blogHeading: "What I *learn* shipping *agents.*",
  // The browser tab and search result title of /blog; the site name is appended. Delete it for a plain "Blog".
  blogTitle: "Blog on AI agents and software factories",
  // Used on /blog and in its structured data. The site name is appended: "... by <name>."
  blogDescription:
    "Notes on AI agents, multi-agent workflows, and scalable software systems",
  // Extra terms the job-posting matcher recognises, on top of every skill and stack entry.
  matchTerms: ["Claude Code", "LLM evaluations", "Multi-agent"],
  // Prompts offered in the Ask AI dialog. {name} becomes your name.
  askAiQuestions: [
    {
      id: "summary",
      label: "Quick summary",
      ask: "summarize who {name} is, the most notable work shipped, and the strongest areas.",
    },
    {
      id: "ai",
      label: "AI work",
      ask: "list the AI products {name} has shipped to production, the role played in each, and the scale.",
    },
    {
      id: "fit",
      label: "Fit for a role",
      ask: "assess how {name}'s experience fits the job posting below. Cover strong matches and gaps.",
    },
    {
      id: "interview",
      label: "Interview prep",
      ask: "suggest five interview questions tailored to {name}'s experience, with what a strong answer would cover.",
    },
  ],
};
