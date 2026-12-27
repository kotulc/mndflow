/** **Where the app's camera looks** (2026-11-08): one shot, worked out from where the app is —
 *  the drawing, what is picked, what is entered or left. The canvas lands it (stage
 *  `useCamera`); nothing else moves the camera. */

import { reached, type Graph, type Id } from "@mnd/core";
import { box_of, type Area, type Scene } from "@mnd/views";
import type { Rect, Shot } from "@mnd/stage";

/** Which camera a drawing has: the map; a treemap diagram entered from it; a layer entered and
 *  fitted; read down the page; any other layer, fitted whole; or the last drawing, held while
 *  the next is laid. */
export type Camera = "map" | "treemap" | "fitted" | "page" | "layer" | "held";

/** Where the app is, as the camera reads it. */
export type Where = {
  graph: Graph;
  scene: Scene;
  as: Camera;
  /** Counted up by every open, entry and leaving: a new count lands again. */
  seq: number;
  /** The map, and the block it is gone to. */
  map: Scene | null;
  focus: Id | null;
  /** The one block picked. */
  one: Id | null;
  /** A block revealed inside a layer, or a page's focus. */
  reveal: Id | null;
  /** The chip just gone up out of, on a map or a treemap: the camera flies out from it. */
  left: Area | null;
  /** Entering a chip: the chip flown into, and the drawing entered once laid. */
  into: { area: Area; scene: Scene | null; as: Camera } | null;
};

/** A page is never magnified past 100%. */
const PAGE = { most: 1 };

/** **The one shot**: entering, the chip flown into as far as the entered drawing will stand,
 *  held while it is laid; a tree view — the map, a treemap diagram — whole, flown out to from a
 *  chip gone up out of; an entered layer, the hops, else held where it last stopped; a page read from its focus; any other layer whole. */
export function shot_of(w: Where): Shot {
  const seq = w.seq;
  if (w.into) {
    const { area, scene, as } = w.into;
    if (!scene) return { box: null, wait: true, seq };
    const then = shot_of({ ...w, scene, as, one: null, reveal: null, left: null,
                           into: null });
    return { box: area, into: { scene, shot: then }, seq };
  }
  const hop = hop_of(w.graph, w.scene, w.one);
  const reveal = box_in(w.scene, w.reveal);
  /** **A tree view is seen whole** (docs/design/chip.md): it is laid the canvas's size, and a
   *  pick is laid larger in place (focus by expanding), so the camera never zooms to one. */
  /** While the next drawing is laid, the last is held. */
  if (w.as === "held") return { box: null, wait: true, seq };
  if (w.as === "map" || w.as === "treemap") {
    return { box: { ...w.scene.areas![0]!, scale: 1 }, from: w.left, seq };
  }
  if (w.as === "fitted") return hop ? { box: hop, seq } : { box: null, hold: true, reveal, seq };
  if (w.as === "page") return { box: null, page: PAGE, reveal, seq };
  return { box: null, reveal, seq };
}

/** A block's box where the drawing draws it. */
function box_in(scene: Scene, id: Id | null): Rect | null {
  const n = id ? scene.nodes.find((x) => x.id === id) : undefined;
  return n ? box_of(n) : null;
}

/** **What the camera fits on a pick** on a layer: the block picked and everything a hop each way
 *  (core `reached`, lifted to the cards drawn), fitted only where it joins something, never
 *  above 100%. A map never fits a pick (the user, 2026-11-22: a treemap draws no hops). */
function hop_of(graph: Graph, scene: Scene, one: Id | null): Rect | null {
  if (scene.areas || !one || !graph.blocks[one]) return null;
  const fit = new Set(reached(graph, one, scene.layer).blocks);
  const boxes = scene.nodes.filter((n) => fit.has(n.id)).map(box_of);
  if (!boxes.length) return null;
  const [x, y] = [Math.min(...boxes.map((b) => b.x)), Math.min(...boxes.map((b) => b.y))];
  return { x, y, w: Math.max(...boxes.map((b) => b.x + b.w)) - x,
           h: Math.max(...boxes.map((b) => b.y + b.h)) - y, scale: 1 };
}
