# Post illustrations

Diagrams and animations drawn as HTML pages, rendered to WebP for a post. How figures look is in [DESIGN.md](DESIGN.md); how to design a post cover is in [COVERS.md](COVERS.md).

```
content/illustrations/
  DESIGN.md          the pattern: our drawing layer around a believable UI layer
  COVERS.md          how to design a post cover, from the idea to the files
  kit/tokens.css     both layers as CSS, drawn light
  kit/kit.js         the frame, corner marks, notes, arrows, and timeline helpers for animations (typing, eased moves, the pointer)
  kit/render.mjs     renders a folder of pages to content/public/images/blog/<folder>/
  variants.json      written by render.mjs: the still of each animation, read by the site
  specimen/          the pattern on one sheet (render it with OUT_DIR, so it isn't published)
  <post>/<page>.html one figure each
```

## Render

```sh
npm i --prefix /tmp/pw playwright-core
PLAYWRIGHT_CORE=/tmp/pw node content/illustrations/kit/render.mjs content/illustrations/mcp-apps [page ...]
```

It needs Microsoft Edge (set `CHANNEL=chrome` for Chrome), ffmpeg built with libwebp, and a network connection (fonts come from Google Fonts).

## Write a page

Each page links `kit/tokens.css`, sets `window.FIGURE = { width, height }` in CSS pixels and draws into `#fig`. It renders at 2x, in light. A page that measures its layout sets `window.READY = false` first and `true` when it's done.

For an animation, also set `duration` (ms), `still` (the ms of the frame readers who prefer reduced motion see) and optionally `fps`, `quality` and `outWidth`, and define `window.render(t)`. It must draw the frame for time `t` from scratch, with no state carried between calls, because the renderer steps `t` frame by frame. Make the last frame meet the first, so the loop doesn't jump. Opened in a browser by hand, a page plays itself (`autoplay()` in `kit.js`). `KEEP_FRAMES=1` keeps the PNG frames to check.

The post links the one file. The site reads `variants.json` and shows the still to readers who prefer reduced motion. Keep the alt text in the post in step with what the figure shows.
