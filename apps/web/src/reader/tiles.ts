/** The map view's boxes: what a layer holds as a treemap, each card as large as all it holds, and those with
 *  room for it open to show what is inside them. */
import { weights, type Entry } from "@mnd/cards";

export type Tile = { id: string; x: number; y: number; w: number; h: number; open: boolean; kids: Tile[] };
type Box = { x: number; y: number; w: number; h: number };

const GAP = 8;
const PAD = 8;
/** An open box's name, over what it holds. */
export const HEAD = 38;
/** The room a box needs to open, and each card in it to be read. */
const OPEN = { w: 180, h: 130 };
const LEAST = { w: 84, h: 44 };

/** `items` filling `box` in rows as near square as they come, largest first (Bruls et al., 2000). */
export function squared<T>(items: readonly { it: T; n: number }[], box: Box): { it: T; box: Box }[] {
  const all = [...items].sort((a, b) => b.n - a.n);
  const total = all.reduce((sum, i) => sum + i.n, 0);
  if (!total || box.w <= 0 || box.h <= 0) return [];
  const scale = box.w * box.h / total;
  const out: { it: T; box: Box }[] = [];
  let { x, y, w, h } = box;
  const worst = (row: number[], side: number) => { const s = row.reduce((a, b) => a + b, 0); return Math.max(...row.map((r) => Math.max(side * side * r / (s * s), s * s / (side * side * r)))); };
  for (let i = 0; i < all.length;) {
    // A tile reads best a little wider than tall
    const down = w > h * 1.15;
    const side = down ? h : w;
    const row = [all[i]!.n * scale];
    while (i + row.length < all.length && worst([...row, all[i + row.length]!.n * scale], side) <= worst(row, side)) row.push(all[i + row.length]!.n * scale);
    const deep = row.reduce((a, b) => a + b, 0) / side;
    let along = 0;
    row.forEach((area, k) => {
      const len = area / deep;
      out.push({ it: all[i + k]!.it, box: down ? { x, y: y + along, w: deep, h: len } : { x: x + along, y, w: len, h: deep } });
      along += len;
    });
    if (down) { x += deep; w -= deep; } else { y += deep; h -= deep; }
    i += row.length;
  }
  return out;
}

export function tiles(cards: readonly Entry[], inside: string | undefined, width: number, height: number): Tile[] {
  const by = new Map(cards.map((c) => [c.id, c]));
  const size = weights(cards);
  const lay = (held: Entry[], box: Box): Tile[] => squared(held.map((it) => ({ it, n: size.get(it.id)! })), { ...box, w: box.w + GAP, h: box.h + GAP }).map(({ it, box: b }) => {
    const own = { x: Math.round(b.x), y: Math.round(b.y), w: Math.round(b.x + b.w - GAP) - Math.round(b.x), h: Math.round(b.y + b.h - GAP) - Math.round(b.y) };
    const kids = it.kids.flatMap((k) => by.get(k) ?? []);
    const within = kids.length && own.w >= OPEN.w && own.h >= OPEN.h ? lay(kids, { x: PAD, y: HEAD, w: own.w - PAD * 2 - 2, h: own.h - HEAD - PAD - 2 }) : [];
    const open = within.length > 0 && within.every((t) => t.w >= LEAST.w && t.h >= LEAST.h);
    return { id: it.id, ...own, open, kids: open ? within : [] };
  });
  return lay(cards.filter((c) => c.parent === inside), { x: 0, y: 0, w: width, h: height });
}
