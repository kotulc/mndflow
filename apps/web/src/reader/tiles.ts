/** The map view's boxes: what a layer holds as a treemap, each card as large as all it holds, and those with
 *  room for it open to show what is inside them. */
import { squared, weights, type Entry } from "@mnd/cards";

export type Tile = { id: string; x: number; y: number; w: number; h: number; open: boolean; kids: Tile[] };
type Box = { x: number; y: number; w: number; h: number };

const GAP = 8;
const PAD = 8;
/** An open box's name, over what it holds. */
export const HEAD = 38;
/** The room a box needs to open, that most cards in it need to be read, and that the rest need to be seen. */
const OPEN = { w: 180, h: 130 };
const LEAST = { w: 84, h: 44 };
const SEEN = { w: 44, h: 26 };
const MOST = .7;

export function tiles(cards: readonly Entry[], inside: string | undefined, width: number, height: number): Tile[] {
  const by = new Map(cards.map((c) => [c.id, c]));
  const size = weights(cards);
  const lay = (held: Entry[], box: Box): Tile[] => squared(held.map((it) => ({ it, n: size.get(it.id)! })), { ...box, w: box.w + GAP, h: box.h + GAP }).map(({ it, box: b }) => {
    const own = { x: Math.round(b.x), y: Math.round(b.y), w: Math.round(b.x + b.w - GAP) - Math.round(b.x), h: Math.round(b.y + b.h - GAP) - Math.round(b.y) };
    const kids = it.kids.flatMap((k) => by.get(k) ?? []);
    const within = kids.length && own.w >= OPEN.w && own.h >= OPEN.h ? lay(kids, { x: PAD, y: HEAD, w: own.w - PAD * 2 - 2, h: own.h - HEAD - PAD - 2 }) : [];
    const open = within.length > 0 && within.every((t) => t.w >= SEEN.w && t.h >= SEEN.h) && within.filter((t) => t.w >= LEAST.w && t.h >= LEAST.h).length >= MOST * within.length;
    return { id: it.id, ...own, open, kids: open ? within : [] };
  });
  return lay(cards.filter((c) => c.parent === inside), { x: 0, y: 0, w: width, h: height });
}
