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
    lead: "*Hi,* I'm {name}. Say what you do in one sentence.",
    more: "Add a line or two about you: what you did before, or [what you make](projects) outside work.",
  },
  selectedWork: {
    title: "Work I'm proud of.",
    mark: "proud",
    description:
      "A few projects from my day job: what they do and the scale they run at.",
  },
  experience: {
    title: "Where I've worked.",
    mark: "worked",
    description: "What shipped in each role, with the scale it reached.",
    note: "newest first",
  },
  projects: {
    title: "Selected public projects.",
    mark: "public",
    description: "Tools, libraries, and apps I have built in the open.",
    note: "built in the open",
  },
  skills: {
    title: "Focused stack, compact toolbox.",
    mark: "Focused",
    description: "The languages, platforms, and tools I use most, in one view.",
    note: "the daily toolbox",
  },
  // The title of /blog; *words between stars* are handwritten. Delete it for a plain "Blog".
  blogHeading: "Notes I *keep* as I build.",
  // The browser tab and search result title of /blog; the site name is appended. Delete it for a plain "Blog".
  blogTitle: "Blog on software engineering",
  // Used on /blog and in its structured data. The site name is appended: "... by <name>."
  blogDescription: "Notes on software engineering and what I learn along the way",
  // Extra terms the job-posting matcher recognises, on top of every skill and stack entry.
  matchTerms: [] as string[],
  // Prompts offered in the Ask AI dialog. {name} becomes your name.
  askAiQuestions: [
    {
      id: "summary",
      label: "Quick summary",
      ask: "summarize who {name} is, the most notable work shipped, and the strongest areas.",
    },
    {
      id: "work",
      label: "Notable work",
      ask: "list the most notable projects {name} has shipped, the role played in each, and the scale.",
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
