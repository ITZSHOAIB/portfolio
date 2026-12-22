// Where each section goes when the page is laid out as a canvas: columns of two in reading
// order, each stacked at its own heights, like a magazine.

export type Size = { w: number; h: number };
export type Tile = { x: number; y: number; w: number; h: number };

/** Tablets and up. On a phone everything would be too small to make out, and scrolling the
 * page is already the natural way through it. CanvasButton.svelte's styles use it too. */
export const CANVAS_ROOM = "(min-width: 48rem) and (min-height: 30rem)";

const sum = (list: number[]) => list.reduce((a, b) => a + b, 0);

export function layOut(sizes: Size[], room: Size, { gap, label, max }: { gap: number; label: number; max: number }): { scale: number; tiles: Tile[] } {
  const cols: number[][] = [];
  for (let i = 0; i < sizes.length; i += 2) cols.push(i + 1 < sizes.length ? [i, i + 1] : [i]);
  const widest = (col: number[]) => Math.max(...col.map((i) => sizes[i].w));
  const scale = Math.min(
    max,
    (room.w - gap * (cols.length - 1)) / sum(cols.map(widest)),
    ...cols.map((c) => (room.h - c.length * label - (c.length - 1) * gap) / sum(c.map((i) => sizes[i].h))),
  );

  const tall = (c: number[]) => sum(c.map((i) => label + sizes[i].h * scale)) + gap * (c.length - 1);
  const top = Math.max(0, (room.h - Math.max(...cols.map(tall))) / 2);
  const tiles: Tile[] = [];
  let x = (room.w - sum(cols.map(widest)) * scale - gap * (cols.length - 1)) / 2;
  for (const col of cols) {
    let y = top;
    for (const i of col) {
      tiles[i] = { x, y: y + label, w: sizes[i].w * scale, h: sizes[i].h * scale };
      y += label + tiles[i].h + gap;
    }
    x += widest(col) * scale + gap;
  }
  return { scale, tiles };
}
