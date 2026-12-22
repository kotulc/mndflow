/** **Which way a flow runs** (layout-plan.md step 2): the kinds laid along an axis, and the one
 *  fixed way each runs, never from the canvas's shape. */

import { chain_of, direction_of, type Graph, type Id } from "@mnd/core";


/** ELK's name for a flow's way. */
export type Way = "RIGHT" | "DOWN";

/** **The kinds laid along an axis** (docs/diagrams/flow.md *Layout*): steps in one row the
 *  diagram's fixed way, never wrapped, each step's first line straight on it. */
const ALONG = ["flow", "state", "dataflow"];

/** A kind laid along an axis: its `direction_of`; none for any other kind. */
export function flow_dir(graph: Graph, layer: Id): Way | undefined {
  const kind = graph.blocks[layer]?.def ? layer : graph.blocks[layer]?.type;
  if (!chain_of(graph, kind).some((d) => ALONG.includes(d.id))) return undefined;
  return direction_of(graph, layer) === "across" ? "RIGHT" : "DOWN";
}
