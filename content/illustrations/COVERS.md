# Cover guide

How to design a post cover. Figures inside posts follow [DESIGN.md](DESIGN.md); the commands and page format are in [README.md](README.md).

A cover gets about a second: on the homepage, in the blog list, or as a link preview. In that second it should say what this post argues, not what the blog looks like.

## 1. Find the picture in the post

The post decides the direction. Not the last cover, and not a house style.

1. Read the whole post. Copy out the two or three lines that carry the argument.
2. Turn one of them into a visual sentence: who does what, and what goes wrong or right.
3. Test it. If the picture would suit another post just as well, keep looking.

| Post | The line or idea | The picture |
|---|---|---|
| MCP Apps are the future of SaaS | Your product's pieces show up inside the chat | Product cards fly into an AI chat, one question at a time |
| Your subagent is a tool call | A subagent is one call that runs its own loop | A call card bursts into its subagents' work, then folds back into one result |
| My Light Software Factory | Agents do the work, I decide twice | A moving wall of pull requests that stops for me at two kinds of tile |
| Eval-driven development | "A single pass tells you very little." | The same shot five times: four bullseyes, and one miss that fails the case |
| Package by feature | "In a layered tree they sit in five folders." In a feature tree, one | Matching files leave the layer folders and gather in one `checkout` folder, which carries the title |
| Harness engineering | Each fix "tightens the harness a notch, and it doesn't slip back" | A climber slips, its harness catches it, and the hold that broke is replaced for good |
| Intent routing isn't multi-agent | "It looks like a team. It isn't one." | An office cut open: agents sealed in separate rooms, one guess lights one of them |

Use the post's own example too. The intent-routing cover's two notes, "Plan my move" and "Get me into Jira", are the message the post opens its argument with.

## 2. Make it its own design

- **No template and no shared cover kit.** Each cover has its own composition, stage, colours and motion.
- **Put it beside the latest covers.** If it repeats their layout, background or devices, change it. Recolouring the same idea isn't a new cover.
- **One scene.** Don't split it into a text half and a picture half. The title belongs to the scene: painted on a wall, typed into a call, printed on a sign.

## 3. Keep it quiet

Draw the idea, then take things away. The first version is nearly always too busy.

- **Three reads, in order.** Write them down before drawing. Intent routing: the title, the one lit room, the note nobody picked up. Anything that isn't one of the three gets quieter or goes.
- **One focal point.** Give the hero a colour nothing else in the scene uses. The router was first the same coral as the lit agent, and the eye bounced between them until it turned navy.
- **Colour carries meaning.** Yellow is lights on, navy is lights off. A colour with no job is noise.
- **Few words.** Title plus five short labels at most. Name only what the story needs: the third room has no name because the message never needed it.
- **A symbol beats a sentence.** A ✓ replaced a "Here's your plan" bubble.
- **Background things stay plain.** The dark rooms lost their monitors, wall objects and "zzz". Closed eyes already said it.
- **Repeat only as often as the point needs.** Three rooms say "separate" as well as four.
- **Plumbing isn't the subject.** Pipes, wires and arrows should be thin, or appear only while something moves through them.
- **No insider details.** If only someone who has read the post would get it, leave it out.

## 4. Draw it well

- **Title:** the post's title, or its claim in under 40 characters. Inter 700–800, tight tracking, about 74–106px on the 1200px canvas, two or three short lines. No subtitle, site mark or tags.
- **One emphasis** on the word that carries the claim ("isn't"): a colour, a highlight or a label. Check its contrast; white on yellow didn't work.
- **Bold, flat colour.** A few saturated colours in large shapes, plus one dark ink. No glows, neon or surface gradients.
- **Any background that suits the scene,** as long as it's clearly a colour and doesn't melt into the site's near-black page.
- **Believable things.** Software looks like a real product with plausible content, never lorem ipsum and never a real company's product.
- **Repeated characters need different poses.** Identical ones look pasted.
- **Tilt, shadows and pills** are fine when the scene is made of loose objects. They aren't required.

## 5. Move it with a reason

- The motion is the idea acted out: set-up, the moment, the result, a beat to read it, a clean reset. 5–10 seconds.
- Keep the title still and readable for the whole loop.
- Open the loop on a full frame, not an empty stage. The first frame is what a visitor sees when the card loads.
- Don't show the ending early. A label such as "never called" can't be there before the call was skipped.
- Ease every move, and hold still between moves. Constant drift is distracting and makes a WebP huge.
- The still must tell the whole story by itself. It's also the link preview.

## 6. Review it

Capture the still and four or five moments, and look at them side by side.

- [ ] At card size (about 440px wide), can you read the title and see the point?
- [ ] Does the eye go to the three reads, in order?
- [ ] Can anything be removed without losing the point? Remove it and look again.
- [ ] Is any text covered, cut off or touching something? Check descenders inside highlights.
- [ ] Is anything poking out from behind an object?
- [ ] Does it look different from the covers next to it on `/blog`?
- [ ] Does it work without having read the post?

Show it before polishing the last details. A wrong direction is cheap to drop at that point.

## 7. Render and publish

1. Draw `content/illustrations/<post>/cover.html` at 1200x630 and set `still` in `window.FIGURE`.
2. Render it with `kit/render.mjs` (see the README). That writes `cover.webp` and `cover.still.webp` to `content/public/images/blog/<post>/`.
3. Make the share image from the still:

   ```sh
   ffmpeg -i cover.still.webp -vf scale=1200:630:flags=lanczos -q:v 3 content/public/images/blog/<slug>.jpg
   ```

4. In the post, `cover:` is the JPEG (link previews) and `coverAnimated:` is the WebP or MP4. A cover may be still only. `coverCard:` is a 960px copy for the cards: `ffmpeg -i <slug>.jpg -vf scale=960:504:flags=lanczos -c:v libwebp -quality 78 cover.card.webp`. Cards show that first and fade the animation in once the page has loaded and the card is near the screen, so a heavy animation doesn't slow the page.
5. Build, then look at the card on `/blog`. Restart `pnpm preview` after every new render: it remembers file sizes from when it started, so a changed image shows as broken.

**Size.** About 20 fps at quality 80, under 800 KB. A simple scene is far smaller: intent routing is 148 KB. If most of the frame moves, set `video: true` (and optionally `crf`, default 26) to render `cover.mp4`: the software-factory wall was 2.8 MB as WebP and 648 KB as MP4. Start a video's loop on the still, so playback begins without a jump from the poster.
