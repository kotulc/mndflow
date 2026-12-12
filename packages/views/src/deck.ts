/** **A Scene as an mndmap drawing** (design.md *Architecture*: mndflow lays out, mndmap plays):
 *  every node and line at the place this projection gave it, so the player draws it as given.
 *  The format is mndmap's (its docs/format.md); the vocabulary its keys name is `glyphs`. */

import { shown_name, type Graph, type Id } from "@mnd/core";
import { box_of, heads, type BoxNode, type Scene } from "./scene";
import { routes_of } from "./avoid";
import { laid_line } from "./svg";

/** One node, placed: absolute `at` and size in pixels, and the holder it sits in. */
export type DeckNode = { id: Id; label: string; role?: string; kind?: string; icon?: string;
                         hue?: number; at: [number, number]; w: number; h: number;
                         parent?: Id };

/** One line, routed: its run and where its name sits. `id` is `from->to`, or `from->to: label`
 *  where a pair has more than one line. */
export type DeckEdge = { id: string; from: Id; to: Id; label?: string; type?: string;
                         heads: [string, string]; dash?: string; hue?: number;
                         points: [number, number][]; label_at?: [number, number] };

/** The drawing, and which deck line each relation drew as (a line standing for several says
 *  each), so a step naming a relation finds its line. */
export type Drawing = { nodes: DeckNode[]; edges: DeckEdge[]; lines: Record<Id, string> };

/** Coordinates to the tenth. */
function round(n: number): number {
  return Math.round(n * 10) / 10;
}

/** **The holder a node sits in**: the wall it is seated on, else the smallest other node whose
 *  box holds its own (a treemap's boxes, a group, a grid). Positions stay absolute. */
function parent_of(node: BoxNode, scene: Scene): Id | undefined {
  if (node.data.on) return node.data.on;
  const b = box_of(node);
  const holders = scene.nodes.filter((n) => n.id !== node.id).map((n) => ({ n, a: box_of(n) }))
    .filter(({ a }) => a.x <= b.x && a.y <= b.y && a.x + a.w >= b.x + b.w && a.y + a.h >= b.y + b.h
      && a.w * a.h > b.w * b.h);
  holders.sort((p, q) => p.a.w * p.a.h - q.a.w * q.a.h);
  return holders[0]?.n.id;
}

/** One node as mndmap reads it. */
function node_of(node: BoxNode, scene: Scene): DeckNode {
  const d = node.data;
  const b = box_of(node);
  const parent = parent_of(node, scene);
  /** Its own icon, else the one its definition names (`card.icon`). */
  const icon = d.icon ?? d.look?.icon;
  return { id: node.id, label: d.label, ...(d.role ? { role: d.role } : {}),
           ...(d.kind ? { kind: d.kind } : {}), ...(icon ? { icon } : {}),
           ...(d.look?.hue !== undefined ? { hue: d.look.hue } : {}),
           at: [round(b.x), round(b.y)], w: round(b.w), h: round(b.h),
           ...(parent ? { parent } : {}) };
}

/** **Every node and line of a scene, as laid out.** Lines are routed as the canvas routes them
 *  (`laid_line`); a line whose ends are not drawn is left out. */
export function drawing_of(graph: Graph, scene: Scene): Drawing {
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
    for (const r of [e.id, ...(e.data?.also ?? [])]) lines[r] = id;
    return [{ id,
              from: e.source, to: e.target, ...(label ? { label } : {}),
              ...(type ? { type: shown_name(graph, type) } : {}),
              heads: [end.from, end.to], ...(dash && dash !== "solid" ? { dash } : {}),
              ...(hue !== undefined ? { hue } : {}),
              points: laid.run.map((p) => [round(p.x), round(p.y)]),
              ...(laid.middle ? { label_at: [round(laid.box.x + laid.box.w / 2),
                                             round(laid.box.y + laid.box.h / 2)] } : {}) }];
  });
  return { nodes: scene.nodes.filter((n) => !n.hidden).map((n) => node_of(n, scene)), edges,
           lines };
}
