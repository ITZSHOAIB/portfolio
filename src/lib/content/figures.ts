// Interactive figures used in posts. A post places one with a line of its own:
//
//   ::figure harness-anatomy
//
// The figures themselves are registered in content/figures/index.ts. Feeds,
// the raw .md copy, llms-full.txt and the MCP server cannot run components,
// so they use each figure's caption and description instead.
// `dark`: drawn as a dark scene, so it stays dark in light mode. Other figures follow the theme.
export type FigureMeta = { caption: string; description: string; dark?: boolean };


// Only spaces may follow the id: `\s*` would also swallow the blank line after the
// figure when the pattern runs over a whole post, gluing the next paragraph to it.
export const FIGURE_LINE = /^::figure\s+([a-z0-9-]+)[ \t\r]*$/;

// The rendered page swaps this placeholder for the figure component.
const PLACEHOLDER = /<div data-figure="([a-z0-9-]+)"><\/div>/;

export type PostSegment =
  | { type: "html"; html: string }
  | { type: "figure"; id: string };

export function splitFigures(html: string): PostSegment[] {
  const parts = html.split(new RegExp(PLACEHOLDER, "g"));
  return parts.flatMap((part, index): PostSegment[] => {
    if (index % 2 === 1) return [{ type: "figure", id: part }];
    return part.trim() ? [{ type: "html", html: part }] : [];
  });
}
