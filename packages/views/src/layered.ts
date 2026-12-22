/** A layer laid out by its relations: flows and states, ranked the way their lines point, with
 *  few crossings. Dagre's layered layout; worked out every draw, never stored. Asides float
 *  beside what they are tied to, as in `auto`. */

import { Graph as Ranks, layout } from "@dagrejs/dagre";
import { dir_of, edges_in, is_aside, is_tie, type Graph, type Id } from "@mnd/core";
import type { Placed } from "./arrange";
import { loose_unit, type Sized } from "./bands";
import { centred, floated } from "./float";
import { flow_dir } from "./way";
import { snap, GAP, SHAPE } from "./size";


/** Every unit placed by rank: a line runs from rank to rank down the page, a backward one read
 *  the way it points. A unit no line meets ranks first. */
export function layered(graph: Graph, layer: Id | null, units: readonly Sized[]): Placed[] {
  const aside = units.filter((it) => is_aside(graph, it.b.id));
  const ranked = units.filter((it) => !is_aside(graph, it.b.id));
  const ids = new Set(ranked.map((it) => it.b.id));
  /** **Inputs to outputs along the canvas** (the user, 2026-11-21): across a landscape canvas,
   *  down a portrait one; a flow its own fixed way (`flow_dir`). */
  const way = layer ? flow_dir(graph, layer) : undefined;
  const placed = !ranked.length ? []
    : ranks(graph, layer, ranked, ids, (way ? way === "RIGHT" : SHAPE.aspect >= 1) ? "LR" : "TB");
  return [...placed, ...floated(graph, layer, aside, placed)];
}

/** The units ranked one way: a line runs from rank to rank, a backward one read the way it
 *  points. */
function ranks(graph: Graph, layer: Id | null, ranked: readonly Sized[], ids: ReadonlySet<Id>,
               rankdir: "TB" | "LR"): Placed[] {
  const g = new Ranks();
  g.setGraph({ rankdir, nodesep: GAP, ranksep: GAP * 2, marginx: 0, marginy: 0 });
  g.setDefaultEdgeLabel(() => ({}));
  for (const it of ranked) g.setNode(it.b.id, { width: it.s.w, height: it.s.h });

  /** A line between two units ranks them; a tie, or a line inside one unit, does not. */
  for (const e of edges_in(graph, layer)) {
    if (is_tie(graph, e.id)) continue;
    const [from, to] = [loose_unit(graph, e.from), loose_unit(graph, e.to)];
    if (from === to || !ids.has(from) || !ids.has(to)) continue;
    if (dir_of(graph, e.id) === "back") g.setEdge(to, from);
    else g.setEdge(from, to);
  }
  layout(g);
  return centred(ranked.map((it) => {
    const at = g.node(it.b.id);
    return { id: it.b.id, x: snap(at.x - it.s.w / 2), y: snap(at.y - it.s.h / 2), ...it.s };
  }));
}
