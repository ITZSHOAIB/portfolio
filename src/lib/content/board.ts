// Where each section goes when the whole page is laid out as one board: columns filled in
// reading order, split wherever that lets everything be shown largest.

export type Size = { w: number; h: number };
export type Tile = { x: number; y: number; w: number; h: number };

export function layOut(sizes: Size[], room: Size, opts: { gap: number; label: number; max: number }): { scale: number; tiles: Tile[] } {
  const { gap, label, max } = opts;
  let best = { scale: 0, columns: [] as number[][] };
  for (let cuts = 0; cuts < 1 << Math.max(0, sizes.length - 1); cuts++) {
    const columns: number[][] = [[]];
    sizes.forEach((_, i) => {
      columns.at(-1)!.push(i);
      if (i < sizes.length - 1 && cuts & (1 << i)) columns.push([]);
    });
    const wide = columns.reduce((sum, c) => sum + Math.max(...c.map((i) => sizes[i].w)), 0);
    const across = (room.w - gap * (columns.length - 1)) / wide;
    const down = Math.min(
      ...columns.map((c) => (room.h - c.length * label - (c.length - 1) * gap) / c.reduce((sum, i) => sum + sizes[i].h, 0)),
    );
    const scale = Math.min(max, across, down);
    if (scale > best.scale) best = { scale, columns };
  }
  const { scale, columns } = best;
  const widths = columns.map((c) => Math.max(...c.map((i) => sizes[i].w)) * scale);
  const heights = columns.map((c) => c.reduce((sum, i) => sum + sizes[i].h * scale + label, gap * (c.length - 1)));
  let x = (room.w - widths.reduce((a, b) => a + b, 0) - gap * (columns.length - 1)) / 2;
  const top = Math.max(0, (room.h - Math.max(0, ...heights)) / 2);
  const tiles: Tile[] = [];
  columns.forEach((c, k) => {
    let y = top;
    for (const i of c) {
      tiles[i] = { x, y: y + label, w: sizes[i].w * scale, h: sizes[i].h * scale };
      y += label + sizes[i].h * scale + gap;
    }
    x += widths[k] + gap;
  });
  return { scale, tiles };
}
