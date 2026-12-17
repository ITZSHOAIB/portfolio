# Illustration design pattern

How the figures inside posts on sohab.dev look. Post covers use the colourful style in section 9, louder than the figures. The older dark covers are in `content/covers`.

## 0. Two layers

Every figure has two layers, and they never borrow from each other.

| | **The drawing** (ours) | **The UI** (what we depict) |
|---|---|---|
| What | Paper, frame, notes, arrows, eyebrows, step numbers, blocks for things with no UI (a server, a protocol), boundaries | Products and apps: the AI chat host, Tasklane, a terminal |
| Looks like | The blog covers: technical drawing | Real software a reader would believe |
| Font | Geist, Geist Mono | Inter (or the product's own) |
| Colour | Greys, mint accent, coral for risk | The product's own brand. Tasklane is indigo. The host is neutral. |
| Radius | 4px small, 6px blocks | Normal UI: 10 windows, 8 cards, 6 controls, 12 chat bubbles |

- Our mint never appears inside the UI layer. The drawing points at the UI from outside: a mint **callout** outline around a piece of it, plus a note.
- The UI layer is never on-brand for us. A reader should see "a product", not "sohab.dev".
- Made-up products get a full, plausible identity of their own (name, logo tile, brand colour, badges), and never a real company's.
- Hosts are generic: "AI chat", neutral greys. Never Claude's or ChatGPT's real branding. Real products appear only in real screenshots, credited.

## 1. Principles

1. **One idea per figure.** If the caption needs "and", it's two figures.
2. **Show the product, not boxes.** Use the UI layer wherever there's a screen. Drawing-layer blocks are only for things with no UI.
3. **The drawing is neutral, plus one accent.** Mint marks the thing the post is about. Coral marks risk.
4. **Slightly rounded, never pills.** Small radii in the drawing, normal UI radii in the UI. Nothing fully round except avatars and the window dots.
5. **Annotate like a drawing.** Labels are mono text on thin leader lines, not badges.
6. **The caption carries the takeaway.** The figure shows it, and the caption says it in one sentence. Alt text describes everything a reader would see, step by step for animations.

## 2. The drawing: canvas

| | Value |
|---|---|
| Paper | `#f7f7f6` |
| Rules, dot field | `#e3e5e4` |
| Crosshair marks | `#b9bfbd` |
| Surface (blocks) | `#ffffff` |
| Border | `#d9dddb` |
| Text strong / body / muted | `#0b0d0c` / `#4a5250` / `#6f7976` |

- Figures are drawn light only. One set of assets serves every theme, so a reader in dark mode sees the same figure.

- **The frame.** Every figure has the covers' frame: rules inset 18px from each edge, a crosshair where they cross, and a sparse dot field (`frame()` in `kit.js`).
- **Corners.** Blocks get crosshair marks on their corners (`corners()`).
- No gradients, no textures beyond the frame and dots. Only UI-layer windows cast a shadow.

## 3. The drawing: colour

| Role | Means | Colour |
|---|---|---|
| **Accent** (mint, the covers' accent) | Your product's server and tools, the path the post is about, success, callouts | ink `#1f7f69`, fill `#e2f2ed`, line `#9fd3c4` |
| **Coral** | Risk, blocked, the sandbox boundary, auth | ink `#b4371c`, fill `#fbe7e1` |
| **Neutral** | Everything else | greys above |

The accent goes on the subject and the one path that matters. If everything is mint, nothing is.

## 4. The drawing: type and elements

- Geist for titles (19px, weight 500, −0.02em) and block titles (15px). Geist Mono for everything else in the drawing: eyebrows, notes, tool names, legends.
- **Eyebrow:** mono, 11px, uppercase, tracking 0.04em, in the accent, or muted for neutral labels. Separate parts with " / ".

| Element | Spec |
|---|---|
| Block (no UI) | Surface, 1px accent-line border, radius 6, crosshair corners, accent eyebrow, block title. |
| Tool name | Mono in a 1px box, radius 4. Your product's tools use the accent fill and line. |
| Boundary | 1px dashed coral, radius 6, coral eyebrow (`YOUR VIEW / SANDBOXED IFRAME`). |
| Callout | A 1.5px mint outline, 5px outside a piece of the UI layer, with a note. Dashed coral for a risky piece. |
| Status | A mono word after a 6px square marker: `■ saved`, `■ blocked`. |
| Step number | An 18px square, radius 4, strong fill, mono numeral. |
| Note | A 2.2px dot on the subject, a 1px leader line, and a mono 11px label at the end (`note()`). Mint for the key note, muted for the rest. At most four per figure. |
| Arrow | 1.25px body grey, round caps, 7px chevron. 1.75px mint for the post's path, one per figure. Dashed `2 6` for "optional", "goes back" or "later". Straight segments, or one bend. |

## 5. The UI layer

Tokens are in `tokens.css` under "the UI". Classes start with `ui-` (the host, windows) or `tl-` (Tasklane).

- **Windows** look like the OS draws them: radius 10, a 30px title bar, red/yellow/green dots, a soft shadow, and the app's name in the bar.
- **The AI chat host** is neutral: the user's message in a grey bubble (radius 12) on the right, the model's text plain, a composer at the bottom. An MCP App appears as a bordered card (radius 8) with a header: the product's logo tile, its name and the tool name in small mono.
- **Tasklane** (the made-up project tracker) uses indigo `#5b5bd6` for its logo, primary buttons and selection. Its badges are radius 4, in red, amber or green tints. Board columns are radius 8 panels holding radius 6 cards. Avatars are round.
- UI text is Inter, 12.5px, with real-looking content: names, counts, dates.

## 6. Motion

- Animated WebP that loops, with no controls. 12–15 fps, 8–16 s.
- One story per loop: set-up, the action, the result, a beat to read it, then a clean reset. The last frame meets the first.
- Ease every move (cubic in-out). Entrances take 250–400ms, travel 700–1000ms. Nothing bounces.
- A pointer (black arrow with a white edge) does the clicking. It moves, pauses on the target and clicks (scale 0.85 for 160ms). The result shows within 150ms.
- Typed text runs at about 18 characters a second. The model's text streams faster, at about 45.
- Drawing-layer notes and callouts may fade in to point at the moment that matters, then stay.
- Every animation has a still: the frame that shows the result. Readers who prefer reduced motion get the still.

## 7. Sizes and files

- Design in CSS pixels, 640–920 wide, and render at 2x. Text stays 11px or larger at 1x.
- Each figure renders to `<name>.webp`, drawn light. An animation also gets `<name>.still.webp`: the frame readers who prefer reduced motion see.
- Target sizes: stills under 120 KB, animations under 400 KB. Encode animations at quality 85 (the default): lower breaks flat panels into blocks.
- The post references the one file: `![alt](/images/blog/<post>/<name>.webp "caption")`. The site finds its still and serves it to readers who prefer reduced motion.
- Fonts load from Google Fonts, so render online, as the covers do.

## 8. Writing in figures

- Drawing-layer words are short labels, eight words at most.
- UI-layer words are what the product would really say.
- Use the post's terms ("MCP App", "your view", "the host") exactly as the post does.
- Keep example data plausible and small: three tasks, not twelve.

Specimen: `content/illustrations/specimen/pattern.html`. Render it with `OUT_DIR=<somewhere> node content/illustrations/kit/render.mjs content/illustrations/specimen`, so it isn't published with the site.

## 9. Covers: a design language, not a template

Post covers are louder than the figures. A cover is what a reader sees before they click: on the homepage, in the blog list, and when it's shared. So it should be bright, bold and alive. The site around it stays calm (dark zinc, one accent), so a bright cover reads as deliberate.

**Every cover is its own design.** There is no cover template and no shared cover kit. Each post gets a concept drawn from its own idea, with its own composition, its own stage and its own motion. Two covers side by side should look like siblings, never like the same layout with new words. Not the same structure either: if one cover is a central card with things around it, the next must not be. What they share is the language below.

The first one is the MCP Apps cover (`mcp-apps/cover.html`): an example of the language, not a starting point to copy.

### Start from the post's idea

Before drawing, write the post's idea as one visual sentence, then draw that.

- MCP Apps: "your product's pieces show up inside the chat" → product cards fly into an AI chat, one question at a time. (This first cover keeps its title column, subtitle and host chips; it predates the one-scene rule and the user chose to keep it.)
- A post on subagents might be a manager handing a sealed task to a worker. A post on evals might be a wall of pass/fail cards with one turning red. Find the picture only this post could have.

The concept decides the layout, and the cover is **one scene, not a layout**. Never split it into a text column and a picture column, or a text row and a picture row. The title lives inside the scene as part of the idea: typed into a composer, written as a tool call's argument, printed on a ticket, stamped on a box. Everything else on the cover acts the idea out around it.

**Only the title.** No subtitle, no `sohab.dev / blog` mark, no tag chips. One animated idea and the title, nothing else.

Example: "Your subagent is a tool call" (`your-subagent-is-a-tool-call/cover.html`). The title is the `task` argument of a big `delegate_researcher({ task: "…" })` card in the centre. While it runs, the subagent's whole loop (its task, searches, tickets, steps, `finish`) bursts out across the frame, then folds back into the card, and one result drops out below.

### What every cover shares

- **Warm, lit backgrounds**, never the site's dark zinc. Paper, sand, a soft pastel, or a bold flat colour, with a quiet texture (contour lines, a grid, grain or dots) chosen for the post.
- **Bold, flat colour.** Saturated colours used as large flat shapes, a few per cover, and at least one dark ink for contrast. No gradients on surfaces, no glows, no neon.
- **Big confident type.** Inter at 700–800, tight tracking, short lines. One emphasis device for the punch (a label, a highlight, a strike, a colour), different per cover.
- **Real-looking things.** When the cover shows software, it looks like a believable product with plausible content (names, amounts, counts, buttons), never lorem ipsum and never a real company's product.
- **Depth through tilt and shadow.** Objects sit at slight angles (2–18°) with soft drop shadows, so the cover feels physical rather than diagrammatic.
- **Friendly shapes.** Generous radii and pills are fine on covers, unlike in the figures.
- **Motion that tells the idea.** An animated cover loops in 5–10 seconds, and its motion *is* the concept (cards flying in, a switch flipping, a test going red then green). Ease everything; a small overshoot on landing. The still is the most alive frame, mid-action.

### Files

- `<post>/cover.html` renders with `kit/render.mjs` to `images/blog/<post>/cover.webp` (animated) and `cover.still.webp`. Set `still` in `window.FIGURE`.
- Make the 1200x630 JPEG from the still: `ffmpeg -i cover.still.webp -vf scale=1200:630:flags=lanczos -q:v 3 content/public/images/blog/<slug>.jpg`.
- In frontmatter, `cover:` is the JPEG (link previews, reduced motion, the video's poster) and `coverAnimated:` the WebP or MP4 (the cards play it). A cover may be still only.
- Render at about 20 fps, quality 80, under 800 KB.
- **Lots of motion goes to MP4.** When most of the frame moves (every row of a wall, a rail, a scroll), WebP pays for every changed pixel on every frame, and video doesn't (the software-factory cover with all four rows moving: 2.8 MB as WebP, 648 KB as MP4 at 24 fps). Set `video: true` (and optionally `crf`, default 26) in `window.FIGURE` to render `cover.mp4`. Start the loop on the still's state so playback begins without a jump from the poster.

### Writing on a cover

- The title is the post's title, or its claim in under 40 characters. It is the only sentence on the cover; any other words belong to the scene (a tool name, a ticket, a button).
- Hold frames still between moves: constant drifting or bobbing bloats a WebP (3 MB versus 600 KB). If the idea needs constant motion, render MP4 instead (see Files).
