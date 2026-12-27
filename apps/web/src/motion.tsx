/** **A presentation played on the stage** (design.md *Architecture*: mndflow draws its own
 *  scene, mndmap supplies the looks): the stop read against the scene the stage draws (views
 *  `stage_slide`), framed at the steps shown by mndmap's `frame`, each item's look from `lights`,
 *  a lit line `LitLine`. Nothing moves but as the editor moves (the user, 2026-12-13): no morph,
 *  no camera of the kit's. */

import { useMemo } from "react";
import { frame, lights, LitLine } from "mndmap";
import "mndmap/style.css";
import { chain_of, diagram_kind, type Graph, type Stop } from "@mnd/core";
import { stage_slide, type Scene } from "@mnd/views";
import type { Motion } from "@mnd/stage";
import "./motion.css";


/** **The looks for `stop` at `shown` steps on `scene`**, or null while the scene is not the
 *  stop's layer (laid out ahead) or nothing plays. */
export function usePlayed(graph: Graph, scene: Scene, stop: Stop | null, on: string | null,
                          shown: number): Motion | null {
  const here = !!stop && scene.layer === on;
  const slide = useMemo(() => (here ? stage_slide(graph, scene, stop) : null),
                            [graph, scene, stop, here]);
  const flow = !!on && !!diagram_kind(graph, on)
    && chain_of(graph, diagram_kind(graph, on)!).some((d) => d.id === "dataflow");
  return useMemo(() => {
    if (!slide) return null;
    const at = frame(slide, Math.min(shown, slide.builds.length));
    return { looks: lights(at, [...slide.nodes, ...slide.edges]), Lit: LitLine, flow };
  }, [slide, shown, flow]);
}
