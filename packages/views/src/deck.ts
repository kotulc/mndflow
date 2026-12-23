/** **A Scene as an mndmap drawing** (design.md *Architecture*: mndflow lays out, mndmap plays):
 *  every node and line at the place this projection gave it, so the player draws it as given.
 *  The format is mndmap's (its docs/format.md); the vocabulary its keys name is `glyphs`. */

import { chain_of, diagram_kind, path, presentations_of, shown_name, type Graph, type Id,
         type Stop } from "@mnd/core";
import { ACROSS } from "./across";
import { box_of, FRAME, heads, type BoxNode, type InnerTile, type Scene } from "./scene";
import { look_of, type Tint } from "./look";
import { at_seat } from "./seat";
import { routes_of } from "./avoid";
import { layer_map, opened } from "./map";
import { layer_scene } from "./layer";
import { laid_line } from "./svg";
import { CANVAS, SHAPE } from "./size";

/** One node, placed: absolute `at` and size in pixels, and the holder it sits in. Its colour is
 *  an identity (`colour`, 1..8, `--mnd-id-N`) where its colormap gave one, else an exact `hue`:
 *  never both. */
export type DeckNode = { id: Id; label: string; role?: string; kind?: string; icon?: string;
                         colour?: number; hue?: number; status?: string;
                         at: [number, number]; w: number; h: number;
                         parent?: Id; size?: number; well?: { top: number; tiles: DeckTile[] };
                         /** Its place in the upright drawing (`deck_of`). */
                         portrait?: { at: [number, number]; w: number; h: number } };

/** One tile in a chip's well, as shares of the well's room (mndmap docs/format.md *Wells*). */
export type DeckTile = { id: Id; label: string; x: number; y: number; w: number; h: number;
                         role?: string; icon?: string; hue?: number; grade?: number;
                         size?: number; more?: boolean; swatch?: { dash?: string; hue?: number } };

/** One line, routed: its run and where its name sits. `id` is `from->to`, or `from->to: label`
 *  where a pair has more than one line. */
export type DeckEdge = { id: string; from: Id; to: Id; label?: string; type?: string;
                         heads: [string, string]; dash?: string; hue?: number; flow?: boolean;
                         points: [number, number][]; label_at?: [number, number];
                         /** Its run in the upright drawing (`deck_of`). */
                         portrait?: { points: [number, number][]; label_at?: [number, number] } };

/** The drawing, and which deck line each relation drew as (a line standing for several says
 *  each), so a step naming a relation finds its line. */
export type Drawing = { nodes: DeckNode[]; edges: DeckEdge[]; lines: Record<Id, string> };

/** Coordinates to the tenth. */
function round(n: number): number {
  return Math.round(n * 10) / 10;
}

type Box = { x: number; y: number; w: number; h: number };

/** Every box that may hold another: each node's, and the diagram's own frame (`FRAME`). */
function boxes_of(scene: Scene): { id: Id; a: Box }[] {
  return [...scene.nodes.map((n) => ({ id: n.id, a: box_of(n) })),
          ...(scene.frame ? [{ id: FRAME, a: scene.frame as Box }] : [])];
}

/** **The holder a node sits in**: the wall it is seated on, else the smallest other box that
 *  holds its own (the frame, a treemap's boxes, a group, a grid). Positions stay absolute. */
function parent_of(node: BoxNode, boxes: readonly { id: Id; a: Box }[]): Id | undefined {
  if (node.data.on) return node.data.on;
  const b = box_of(node);
  const holders = boxes.filter(({ id, a }) => id !== node.id && a.x <= b.x && a.y <= b.y
    && a.x + a.w >= b.x + b.w && a.y + a.h >= b.y + b.h && a.w * a.h > b.w * b.h);
  holders.sort((p, q) => p.a.w * p.a.h - q.a.w * q.a.h);
  return holders[0]?.id;
}

/** **The diagram's frame and the ports in its walls**, as nodes: the frame titled with the
 *  layer's name, each port a named seat on its wall. Lines to either already end at these ids. */
function frame_nodes(scene: Scene): DeckNode[] {
  const f = scene.frame;
  if (!f) return [];
  const place = (b: Box) => ({ at: [round(b.x), round(b.y)] as [number, number], w: round(b.w),
                                h: round(b.h) });
  return [{ id: FRAME, label: f.label, ...(f.role ? { role: f.role } : {}), ...place(f) },
          ...f.ports.map((p) => ({ id: p.id, label: p.label, role: "interface",
                                   ...place(at_seat(f, p)), parent: FRAME }))];
}

/** The identity hue a tint names, where it names one rather than a family. */
function hue_of(tint: Tint | undefined): number | undefined {
  const h = tint?.style?.["--card-h"];
  return h === undefined ? undefined : Number(h);
}

/** One well tile as mndmap reads it. */
function tile_of(t: InnerTile): DeckTile {
  const hue = hue_of(t.tint);
  const dash = t.swatch?.["data-border-style"];
  const stroke = hue_of(t.swatch);
  const share = (n: number) => Math.round(n * 1000) / 1000;
  return { id: t.id, label: t.label, x: share(t.x), y: share(t.y), w: share(t.w), h: share(t.h),
           ...(t.role ? { role: t.role } : {}), ...(hue !== undefined ? { hue } : {}),
           ...(t.grade ? { grade: t.grade } : {}), ...(t.size ? { size: t.size } : {}),
           ...(t.more ? { more: true } : {}),
           ...(t.swatch ? { swatch: { ...(dash ? { dash } : {}),
                                      ...(stroke !== undefined ? { hue: stroke } : {}) } } : {}) };
}

/** One node as mndmap reads it; a map chip with its name's size and its well. */
function node_of(graph: Graph, node: BoxNode, boxes: readonly { id: Id; a: Box }[]): DeckNode {
  const d = node.data;
  /** A card's look; a box, which carries only its tint, its colormap's colour alone. */
  const mapped = !d.look && graph.blocks[node.id] ? look_of(graph, node.id) : undefined;
  const look = d.look ?? (mapped?.legend ? mapped : undefined);
  /** Where it stands: a box's too, which carries only its tint. */
  const stood = (d.look ?? mapped)?.status;
  const b = box_of(node);
  const parent = parent_of(node, boxes);
  /** Its own icon, else the one its definition names (`card.icon`). */
  const icon = d.icon ?? d.look?.icon;
  return { id: node.id, label: d.label, ...(d.role ? { role: d.role } : {}),
           ...(d.kind ? { kind: d.kind } : {}), ...(icon ? { icon } : {}),
           ...(look?.colour !== undefined ? { colour: look.colour }
             : look?.hue !== undefined ? { hue: look.hue } : {}),
           ...(stood ? { status: stood.is } : {}),
           at: [round(b.x), round(b.y)], w: round(b.w), h: round(b.h),
           ...(parent ? { parent } : {}), ...(d.size ? { size: d.size } : {}),
           ...(d.tiles?.length && d.well !== undefined
             ? { well: { top: round(d.well), tiles: d.tiles.map(tile_of) } } : {}) };
}

/** The relation a drawn line stands for, as a step names it: a line across the frame by what it
 *  draws. */
const relation_of = (r: Id): Id => (r.startsWith(ACROSS) ? r.slice(ACROSS.length) : r);

/** **Every node and line of a scene, as laid out.** Lines are routed as the canvas routes them
 *  (`laid_line`); a line whose ends are not drawn is left out. On a dataflow (`flow`) every line
 *  carries data, so the player sends a datum along it. */
export function drawing_of(graph: Graph, scene: Scene, flow = false): Drawing {
  const runs = routes_of(scene);
  const pairs = new Map<string, number>();
  for (const e of scene.edges) pairs.set(`${e.source}->${e.target}`,
                                         (pairs.get(`${e.source}->${e.target}`) ?? 0) + 1);
  const lines: Record<Id, string> = {};
  const edges = scene.edges.flatMap((e): DeckEdge[] => {
    const laid = laid_line(e, scene, runs);
    if (!laid) return [];
    const pair = `${e.source}->${e.target}`;
    const label = String(e.label ?? "");
    const type = graph.edges[e.id]?.type;
    const end = heads(e.data);
    const dash = e.data?.wire?.border_style;
    const hue = e.data?.wire?.hue;
    const id = (pairs.get(pair) ?? 0) > 1 && label ? `${pair}: ${label}` : pair;
    for (const r of [e.id, ...(e.data?.also ?? [])]) lines[relation_of(r)] = id;
    return [{ id,
              from: e.source, to: e.target, ...(label ? { label } : {}),
              ...(type ? { type: shown_name(graph, type) } : {}),
              heads: [end.from, end.to], ...(dash && dash !== "solid" ? { dash } : {}),
              ...(hue !== undefined ? { hue } : {}), ...(flow ? { flow } : {}),
              points: laid.run.map((p) => [round(p.x), round(p.y)]),
              ...(laid.middle ? { label_at: [round(laid.box.x + laid.box.w / 2),
                                             round(laid.box.y + laid.box.h / 2)] } : {}) }];
  });
  const boxes = boxes_of(scene);
  return { nodes: [...frame_nodes(scene),
                   /** About's notes are the app's (▶ entries, its library), never a slide's. */
                   ...scene.nodes.filter((n) => !n.hidden && n.type !== "about")
                     .map((n) => node_of(graph, n, boxes))],
           edges, lines };
}


/** One step as a build: what it rings, and its sentence. */
export type Build = { mark: string[]; text: string };

/** One stop as a slide: its drawing, its summary the slide's line, a build per step. */
export type Slide = Omit<Drawing, "lines"> & { title: string; text: string; builds: Build[];
                                              focus?: string[];
                                              /** How it replaces the slide before; unset, the
                                               *  player's own. */
                                              transition?: "morph" };

/** A legend row: a colour's name and the colour, or a status's name and the status. */
export type DeckLegendRow = { name: string; colour?: number; hue?: number; status?: string };

/** A presentation as an mndmap deck; `legend`, the colormap rows its slides use, in the
 *  colormap's order, where any card is coloured by one. */
export type Deck = { title: string; pace?: number; legend?: DeckLegendRow[]; slides: Slide[] };

/** What a drawing names: its nodes' ids, and the line each relation drew as. */
type Names = { ids: ReadonlySet<Id>; lines: Readonly<Record<Id, string>> };

/** **The nearest drawn**: the block itself where the drawing has it (or draws it across the
 *  frame), else its closest holder that is drawn (a part inside a closed treemap box rings the
 *  box). */
function drawn_as(graph: Graph, id: Id, { ids }: Names): Id | null {
  for (const b of [...path(graph, id)].reverse()) {
    if (ids.has(b.id)) return b.id;
    if (ids.has(`${ACROSS}${b.id}`)) return `${ACROSS}${b.id}`;
  }
  return null;
}

/** What a step lights: its line where the drawing has it, else both ends (a treemap draws no
 *  lines); a marked block, or its nearest drawn holder. */
function lit(graph: Graph, step: NonNullable<Stop["steps"]>[number], names: Names): string[] {
  if (step.relation) {
    const line = names.lines[step.relation];
    if (line) return [line];
    const r = graph.edges[step.relation];
    return r ? [r.from, r.to].map((id) => drawn_as(graph, id, names)).filter((x): x is Id => !!x)
      : [];
  }
  const at = step.mark ? drawn_as(graph, step.mark, names) : null;
  return at ? [at] : [];
}

/** A stop's builds and focus, read against what a drawing names. The focus is its `fit`, else
 *  every block its steps touch, else its `at` (presentations.md *The file*). */
function cues_of(graph: Graph, stop: Stop, names: Names): { builds: Build[]; focus: Id[] } {
  const touched = (stop.steps ?? []).flatMap((t) => {
    const r = t.relation ? graph.edges[t.relation] : undefined;
    return r ? [r.from, r.to] : t.mark ? [t.mark] : [];
  });
  const fit = stop.fit ?? (touched.length ? touched : [stop.at]);
  return { builds: (stop.steps ?? []).map((t) => ({ mark: lit(graph, t, names), text: t.text })),
           focus: [...new Set(fit.map((id) => drawn_as(graph, id, names))
             .filter((x): x is Id => !!x))] };
}

/** One node or line as the motion reads it: a node by the box holding it, a line by its ends. */
export type Cue = { id: string; parent?: string; from?: string; to?: string };

/** **A stop played on the stage's own scene** (mndmap's motion kit, `frame`/`lights`): every
 *  node, the frame and its ports by the ids the stage draws them under, every line by its ends,
 *  a build per step, the stop's `fit` its focus. */
export type StageSlide = { nodes: Cue[]; edges: (Cue & { from: string; to: string })[];
                           builds: (Build & { show: string[]; focus: string[] })[];
                           text: string; focus: Id[] };

export function stage_slide(graph: Graph, scene: Scene, stop: Stop): StageSlide {
  const boxes = boxes_of(scene);
  const nodes: Cue[] = [...frame_nodes(scene).map((n) => ({ id: n.id, ...(n.parent
                                                             ? { parent: n.parent } : {}) })),
                        ...scene.nodes.map((n) => {
                          const parent = parent_of(n, boxes);
                          return { id: n.id, ...(parent ? { parent } : {}) };
                        })];
  const lines: Record<Id, string> = {};
  for (const e of scene.edges) {
    for (const r of [e.id, ...(e.data?.also ?? [])]) lines[relation_of(r)] = e.id;
  }
  const { builds, focus } = cues_of(graph, stop, { ids: new Set(nodes.map((n) => n.id)), lines });
  return { nodes, edges: scene.edges.map((e) => ({ id: e.id, from: e.source, to: e.target })),
           builds: builds.map((b) => ({ ...b, show: [], focus: [] })), text: stop.summary, focus };
}

/** **One stop as a slide**: what it shows — its diagram, else the model's treemap with the stop's
 *  boxes open — laid out and routed as the app does; a build per step; its `fit` the focus. */
async function slide_of(graph: Graph, model: Id, stop: Stop)
    : Promise<{ slide: Slide; rows: Ranked[] }> {
  const on = stop.show ?? model;
  const kind = diagram_kind(graph, on);
  const scene = kind
    ? await layer_scene(graph, on, "internal")
    : layer_map(graph, on, stop.open ?? opened(graph, on, model));
  const flow = !!kind && chain_of(graph, kind).some((d) => d.id === "dataflow");
  const drawing = drawing_of(graph, scene, flow);
  const { builds, focus } = cues_of(graph, stop, { ids: new Set(drawing.nodes.map((n) => n.id)),
                                                   lines: drawing.lines });
  const { lines: _, ...drawn } = drawing;
  return { slide: { title: stop.title, text: stop.summary, ...drawn, builds,
                    ...(focus.length ? { focus } : {}) }, rows: rows_of(graph, scene) };
}

/** A legend row with its rule's place in its colormap. */
type Ranked = DeckLegendRow & { at: number };

/** Colour rows first, then status rows, each in its colormap's order. */
function ranked(a: Ranked, z: Ranked): number {
  return Number(!!a.status) - Number(!!z.status) || a.at - z.at || a.name.localeCompare(z.name);
}

/** **The colormap rows a scene uses**: each coloured block's row and each status's, once by name
 *  — read from the block's look, so a treemap box, which carries only its tint, is keyed too. */
function rows_of(graph: Graph, scene: Scene): Ranked[] {
  const out = new Map<string, Ranked>();
  for (const n of scene.nodes) {
    const look = graph.blocks[n.id] ? look_of(graph, n.id) : n.data.look;
    const stood = look?.status;
    if (stood && !out.has(`status|${stood.name}`)) {
      out.set(`status|${stood.name}`, { name: stood.name, at: stood.at, status: stood.is });
    }
    if (!look?.legend || out.has(look.legend.name)) continue;
    /** A family's colour is the theme's, which a deck does not carry: drawn plain, unkeyed. */
    if (look.colour === undefined && look.hue === undefined) continue;
    out.set(look.legend.name, { name: look.legend.name, at: look.legend.at,
                                ...(look.colour !== undefined ? { colour: look.colour }
                                  : { hue: look.hue! }) });
  }
  return [...out.values()];
}

/** **A model's presentation as a deck** (mndflow lays out, mndmap plays): the one named, else its
 *  first, laid out twice at the deck's own canvases (`DECK`), never the editor's, so a deck is one
 *  file wherever it is written: landscape, and upright as each node's and line's `portrait`, which
 *  the player draws on a stage taller than wide. A stop leading `into` another tour is a slide
 *  like any other; the host swaps in the deck of the tour it leads into. */
export async function deck_of(graph: Graph, model: Id, name?: string): Promise<Deck> {
  const wide = await at_canvas(DECK.wide, () => laid_deck(graph, model, name));
  const tall = await at_canvas(DECK.tall, () => laid_deck(graph, model, name));
  return { ...wide, slides: wide.slides.map((s, i) => upright(s, tall.slides[i])) };
}

/** **The canvases a deck is laid out at**: the app's default landscape, and an upright one about
 *  a phone's stage, so a phone plays it near 1:1 and its names stay readable whole. */
const DECK = { wide: { w: 1200, h: 750 }, tall: { w: 360, h: 640 } };

/** Something laid out at a canvas, the views' own canvas put back after. */
async function at_canvas<T>(at: { w: number; h: number }, lay: () => Promise<T>): Promise<T> {
  const was = { ...CANVAS, aspect: SHAPE.aspect };
  Object.assign(CANVAS, at);
  SHAPE.aspect = at.w / at.h;
  try { return await lay(); }
  finally {
    Object.assign(CANVAS, { w: was.w, h: was.h });
    SHAPE.aspect = was.aspect;
  }
}

/** **A slide with its upright drawing**, where the upright one draws every node it does, by id;
 *  else the slide as it is, played landscape everywhere. A line the upright drawing lacks is
 *  drawn straight. */
function upright(wide: Slide, tall: Slide | undefined): Slide {
  const nodes = new Map((tall?.nodes ?? []).map((n) => [n.id, n]));
  if (!wide.nodes.every((n) => nodes.has(n.id))) return wide;
  const edges = new Map((tall?.edges ?? []).map((e) => [e.id, e]));
  return { ...wide,
    nodes: wide.nodes.map((n) => {
      const t = nodes.get(n.id)!;
      return { ...n, portrait: { at: t.at, w: t.w, h: t.h } };
    }),
    edges: wide.edges.map((e) => {
      const t = edges.get(e.id);
      return t ? { ...e, portrait: { points: t.points,
                                     ...(t.label_at ? { label_at: t.label_at } : {}) } } : e;
    }) };
}

/** The deck, at whatever canvas is set. */
async function laid_deck(graph: Graph, model: Id, name?: string): Promise<Deck> {
  const all = presentations_of(graph, model);
  const p = name ? all.find((x) => x.name === name) : all[0];
  if (!p) throw new Error(name ? `no presentation called "${name}": ${all.map((x) => x.name)
    .join(", ") || "none"}` : "the model has no presentation");
  const slides: Slide[] = [];
  const rows = new Map<string, Ranked>();
  let drawn: Id | null = null;
  for (const stop of p.stops) {
    const made = await slide_of(graph, model, stop);
    /** A slide redrawing the one before morphs: sliding an identical picture past reads as
     *  nothing happening. */
    const on = stop.show ?? model;
    slides.push(on === drawn ? { ...made.slide, transition: "morph" } : made.slide);
    drawn = on;
    for (const row of made.rows) {
      const key = row.status ? `status|${row.name}` : row.name;
      if (!rows.has(key)) rows.set(key, row);
    }
  }
  /** The legend: only rows some slide uses, in their colormap's order. */
  const legend = [...rows.values()].sort(ranked).map(({ at: _, ...row }) => row);
  return { title: p.name, ...(p.pace !== undefined ? { pace: p.pace } : {}),
           ...(legend.length ? { legend } : {}), slides };
}
