// Where each section goes when the page is laid out as a canvas: two rows in reading order,
// split where that shows everything largest. A tall narrow screen would make two rows tiny,
// so there it is columns, each filled from the top.

export type Size = { w: number; h: number };
export type Tile = { x: number; y: number; w: number; h: number };
type Options = { gap: number; label: number; max: number };
type Board = { scale: number; tiles: Tile[]; rows: boolean };

const sum = (list: number[]) => list.reduce((a, b) => a + b, 0);
const indexes = (from: number, to: number) => Array.from({ length: to - from }, (_, i) => from + i);

function twoRows(sizes: Size[], room: Size, { gap, label, max }: Options): Board {
  let scale = 0;
  let rows: number[][] = [];
  for (let cut = 1; cut <= Math.max(1, sizes.length - 1); cut++) {
    const split = [indexes(0, cut), indexes(cut, sizes.length)].filter((r) => r.length);
    const across = Math.min(...split.map((r) => (room.w - gap * (r.length - 1)) / sum(r.map((i) => sizes[i].w))));
    const down = (room.h - split.length * label - (split.length - 1) * gap) / sum(split.map((r) => Math.max(...r.map((i) => sizes[i].h))));
    const k = Math.min(max, across, down);
    if (k > scale) [scale, rows] = [k, split];
  }
  const tiles: Tile[] = [];
  const wide = Math.max(...rows.map((r) => sum(r.map((i) => sizes[i].w * scale)) + gap * (r.length - 1)));
  const tall = sum(rows.map((r) => label + Math.max(...r.map((i) => sizes[i].h * scale)))) + gap * (rows.length - 1);
  let y = Math.max(0, (room.h - tall) / 2);
  for (const r of rows) {
    let x = (room.w - wide) / 2;
    for (const i of r) {
      tiles[i] = { x, y: y + label, w: sizes[i].w * scale, h: sizes[i].h * scale };
      x += tiles[i].w + gap;
    }
    y += label + Math.max(...r.map((i) => tiles[i].h)) + gap;
  }
  return { scale, tiles, rows: true };
}

function columns(sizes: Size[], room: Size, { gap, label, max }: Options): Board {
  let scale = 0;
  let best: number[][] = [];
  for (let cuts = 0; cuts < 1 << Math.max(0, sizes.length - 1); cuts++) {
    const cols: number[][] = [[]];
    sizes.forEach((_, i) => {
      cols.at(-1)!.push(i);
      if (i < sizes.length - 1 && cuts & (1 << i)) cols.push([]);
    });
    const across = (room.w - gap * (cols.length - 1)) / sum(cols.map((c) => Math.max(...c.map((i) => sizes[i].w))));
    const down = Math.min(...cols.map((c) => (room.h - c.length * label - (c.length - 1) * gap) / sum(c.map((i) => sizes[i].h))));
    const k = Math.min(max, across, down);
    if (k > scale) [scale, best] = [k, cols];
  }
  const widths = best.map((c) => Math.max(...c.map((i) => sizes[i].w)) * scale);
  const tiles: Tile[] = [];
  let x = (room.w - sum(widths) - gap * (best.length - 1)) / 2;
  best.forEach((c, k) => {
    let y = 0;
    for (const i of c) {
      tiles[i] = { x, y: y + label, w: sizes[i].w * scale, h: sizes[i].h * scale };
      y += label + tiles[i].h + gap;
    }
    x += widths[k] + gap;
  });
  return { scale, tiles, rows: false };
}

export function layOut(sizes: Size[], room: Size, options: Options): Board {
  const rows = twoRows(sizes, room, options);
  const cols = columns(sizes, room, options);
  return rows.scale >= cols.scale * 0.75 ? rows : cols;
}
