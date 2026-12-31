/** Where the reader draws a layer of cards: each card's box, each line's route and its name's place, by
 *  ELK, whichever way fills the canvas best. */
import type { ELK as Engine, ElkNode } from "elkjs/lib/elk-api";
import { short, type End, type Entry, type Line, type System } from "@mnd/cards";

export type Point = { x: number; y: number };
export type Placed = { cards: Map<string, { x: number; y: number; w: number; h: number }>;
                       lines: { line: Line; points: Point[]; name?: { x: number; y: number; w: number; text: string } }[];
                       /** Round the cards and the lines between them, for the card that holds them. */
                       frame: { x: number; y: number; w: number; h: number } };

export const WIDE = 272;
const LETTER = 6.6;
const ROW = 20;

/** The room a name and the line under it take, its icon beside both. */
const HEAD = 54;

type Show = System["show"];
export const shows = (show: Show, what: NonNullable<Show>[number]): boolean => !show || show.includes(what);

/** The most cards drawn inside a card, two to a row, and a row's height. */
export const WITHIN = 6;
const TILE = 30;

/** A card's height: its head, up to three lines of what it is, and its tags, the cards inside it, and the way in
 *  and its presentation, where it has and shows them. */
export function height(c: Entry, show?: Show): number {
  if (c.outside) return HEAD;
  const lines = shows(show, "description") ? Math.min(3, Math.ceil((c.description?.length ?? 0) * 6.7 / (WIDE - 30))) : 0;
  const parts = shows(show, "parts");
  const held = parts ? Math.min(WITHIN, c.kids.length) : 0;
  return HEAD + (lines ? lines * ROW + 8 : 0) + (c.tags.length && shows(show, "tags") ? 32 : 0) + (held ? Math.ceil(held / 2) * TILE + 20 : 0) + (held || parts && c.pages || c.deck || c.slides ? 32 : 0);
}

/** An end's height, and the room a frame keeps round what it holds, and over it for its name. */
const END = 38;
const ROUND = 22;
const OVER = 52;
/** What a frame's name and its icon take at the left of its head, and its presentation at the right. */
const said = (c: Entry) => ({ before: 78 + c.name.length * 9, after: c.deck || c.slides ? 116 : ROUND });
/** The room between it and what goes in or comes out. */
const CLEAR = 28;

/** What lays a graph out. */
export type ELK = Pick<Engine, "layout">;

/** What is tried: the way the layers run, and how lines running in circles are broken. */
const WAYS = ["RIGHT", "DOWN"].flatMap((way) => ["GREEDY", "DEPTH_FIRST", "MODEL_ORDER"].map((cycles) => ({
  "elk.direction": way, "elk.layered.cycleBreaking.strategy": cycles })));

const made = new Map<string, Promise<Placed>>();

/** The layer laid out for a canvas `aspect` times as wide as tall; kept, so going back is at once. */
export function place(elk: ELK, cards: readonly Entry[], lines: readonly Line[], aspect: number, show?: Show, ends: readonly End[] = [], holder?: Entry): Promise<Placed> {
  const shape = aspect > 1.3 ? 1.7 : aspect > .9 ? 1.1 : .6;
  const key = JSON.stringify([cards.map((c) => [c.id, height(c, show)]), ends, lines, shape, holder && said(holder)]);
  const had = made.get(key);
  if (had) return had;
  const next = laid(elk, cards, lines, shape, show, ends, holder);
  made.set(key, next);
  return next;
}

async function laid(elk: ELK, cards: readonly Entry[], lines: readonly Line[], shape: number, show: Show, ends: readonly End[], holder?: Entry): Promise<Placed> {
  const graph = (options: Record<string, string>): ElkNode => ({
    id: "layer",
    layoutOptions: { "elk.algorithm": "layered", "elk.edgeRouting": "ORTHOGONAL", "elk.aspectRatio": String(shape), "elk.spacing.nodeNode": "44",
      "elk.layered.spacing.nodeNodeBetweenLayers": "56", "elk.spacing.edgeNode": "26", "elk.spacing.edgeEdge": "18", "elk.layered.spacing.edgeNodeBetweenLayers": "26",
      "elk.spacing.edgeLabel": "4", "elk.layered.nodePlacement.strategy": "NETWORK_SIMPLEX", "elk.layered.considerModelOrder.strategy": "NODES_AND_EDGES", ...options },
    children: [...cards.map((c) => ({ id: c.id, width: WIDE, height: height(c, show) })),
      // What goes in stands before every card, and what comes out after
      ...ends.map((e) => ({ id: e.id, width: e.name.length * 8 + 34, height: END, layoutOptions: { "elk.layered.layering.layerConstraint": e.side === "in" ? "FIRST_SEPARATE" : "LAST_SEPARATE" } }))],
    edges: lines.map((l, i) => {
      const text = short(l.label);
      return { id: String(i), sources: [l.from], targets: [l.to],
        ...(text && { labels: [{ id: `name${i}`, text, width: text.length * LETTER + 14, height: 22, layoutOptions: { "elk.edgeLabels.inline": "true", "elk.edgeLabels.placement": "CENTER" } }] }) };
    }),
  });
  // A flow only ever runs forward
  const all = await Promise.all((ends.length ? WAYS.filter((w) => w["elk.layered.cycleBreaking.strategy"] === "GREEDY") : lines.length ? WAYS : WAYS.slice(0, 1)).map((o) => elk.layout(graph(o)).catch(() => null)));
  // The one that draws largest; the first among near equals, so a layer holds still
  const scale = (g: ElkNode) => Math.min(shape / g.width!, 1 / g.height!);
  const best = all.filter((g): g is ElkNode => !!g).reduce((a, b) => scale(b) > scale(a) * 1.04 ? b : a);
  const held = new Set(cards.map((c) => c.id));
  const across = best.edges!.flatMap((e) => { const s = e.sections![0]!; return [s.startPoint, ...s.bendPoints ?? [], s.endPoint]; });
  const own = best.children!.filter((c) => held.has(c.id));
  const [left, right] = [Math.min(...own.map((c) => c.x!)), Math.max(...own.map((c) => c.x! + c.width!))];
  const [top, foot] = [Math.min(...own.map((c) => c.y!)), Math.max(...own.map((c) => c.y! + c.height!))];
  // A line on its way through bends inside the frame too, whichever way the layers run
  const down = best.layoutOptions?.["elk.direction"] === "DOWN";
  const xs = [left, right, ...across.filter((p) => down && p.y > top && p.y < foot).map((p) => p.x)];
  const ys = [top, foot, ...across.filter((p) => !down && p.x > left && p.x < right).map((p) => p.y)];
  // Drawn down, lines come in through its head: it is as wide as keeps what it says there out of their way
  const into = new Set(ends.filter((e) => e.side === "in").map((e) => e.id));
  const heads = down && holder ? best.edges!.filter((e) => into.has(lines[Number(e.id)]!.from)).flatMap((e) => { const s = e.sections![0]!; return [s.startPoint, ...s.bendPoints ?? [], s.endPoint]; }).filter((p) => p.y <= top).map((p) => p.x) : [];
  const [x, y] = [Math.min(Math.min(...xs) - ROUND, ...heads.map((h) => h - said(holder!).before)), Math.min(...ys) - OVER];
  const frame = { x, y, w: Math.max(Math.max(...xs) + ROUND, ...heads.map((h) => h + said(holder!).after)) - x, h: Math.max(...ys) + ROUND - y };
  const boxes = new Map(best.children!.map((c) => [c.id, { x: c.x!, y: c.y!, w: c.width!, h: c.height! }]));
  // The ends stand clear of the frame, over its name too when the layers run down
  const [at, size] = down ? ["y", "h"] as const : ["x", "w"] as const;
  const moved = new Map(ends.map((e) => {
    const b = boxes.get(e.id)!;
    const by = e.side === "in" ? Math.min(0, frame[at] - CLEAR - b[at] - b[size]) : Math.max(0, frame[at] + frame[size] + CLEAR - b[at]);
    boxes.set(e.id, { ...b, [at]: b[at] + by });
    return [e.id, by];
  }));
  const tied = (p: Point, id: string): Point => ({ ...p, [at]: p[at] + (moved.get(id) ?? 0) });
  return {
    frame, cards: boxes,
    lines: lines.map((line, i) => {
      const e = best.edges!.find((x) => x.id === String(i))!;
      const s = e.sections![0]!;
      const name = e.labels?.[0];
      return { line, points: [tied(s.startPoint, line.from), ...s.bendPoints ?? [], tied(s.endPoint, line.to)], ...(name && { name: { x: name.x!, y: name.y!, w: name.width!, text: name.text! } }) };
    }),
  };
}

/** A route as a path, its corners square. */
export const path = (points: readonly Point[]): string => points.map((p, i) => `${i ? "L" : "M"}${p.x} ${p.y}`).join("");
