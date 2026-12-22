// Where each section goes when the page is laid out as a canvas: columns of two in reading
// order, each stacked at its own heights, like a magazine. A tall narrow screen would make
// that tiny, so there the columns are split wherever everything shows largest.

export type Size = { w: number; h: number };
export type Tile = { x: number; y: number; w: number; h: number };
type Options = { gap: number; label: number; max: number };

const sum = (list: number[]) => list.reduce((a, b) => a + b, 0);

/** Every way to cut the sections into columns, keeping their order. */
function* splits(count: number) {
  for (let cuts = 0; cuts < 1 << Math.max(0, count - 1); cuts++) {
    const cols: number[][] = [[]];
    for (let i = 0; i < count; i++) {
      cols.at(-1)!.push(i);
      if (i < count - 1 && cuts & (1 << i)) cols.push([]);
    }
    yield cols;
  }
}

export function layOut(sizes: Size[], room: Size, { gap, label, max }: Options): { scale: number; tiles: Tile[]; pairs: boolean } {
  const widest = (col: number[]) => Math.max(...col.map((i) => sizes[i].w));
  const fit = (cols: number[][]) =>
    Math.min(
      max,
      (room.w - gap * (cols.length - 1)) / sum(cols.map(widest)),
      ...cols.map((c) => (room.h - c.length * label - (c.length - 1) * gap) / sum(c.map((i) => sizes[i].h))),
    );

  let cols: number[][] = [];
  for (let i = 0; i < sizes.length; i += 2) cols.push(i + 1 < sizes.length ? [i, i + 1] : [i]);
  let scale = fit(cols);
  let pairs = true;
  for (const split of splits(sizes.length)) {
    const k = fit(split);
    // Only when it makes a real difference.
    if (k > (pairs ? scale / 0.75 : scale)) [scale, cols, pairs] = [k, split, false];
  }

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
  return { scale, tiles, pairs };
}
