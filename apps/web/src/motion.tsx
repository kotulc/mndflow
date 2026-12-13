/** **A presentation played on the stage** (design.md *Architecture*: mndflow draws its own
 *  scene, mndmap supplies the motion): the stop read against the scene the stage draws (views
 *  `stage_slide`), framed at the steps shown by mndmap's `frame`, each item's look from `lights`,
 *  shared nodes moved by `useMorph`, the camera mndmap's `useCamera`, a lit line `LitLine`. */

import { useMemo } from "react";
import { frame, lights, LitLine, useCamera, useMorph, type Box, type Frame,
         type Slide } from "mndmap";
import "mndmap/style.css";
import { chain_of, diagram_kind, type Graph, type Stop } from "@mnd/core";
import { box_of, stage_slide, FRAME, type Scene } from "@mnd/views";
import { FLIGHT, still, type Motion } from "@mnd/stage";
import "./motion.css";


/** How long a move and a camera flight take: the stage's flight, none where motion is reduced. */
const ms = () => (still() ? 0 : FLIGHT);

/** mndmap's camera, run inside the stage's canvas. */
function Camera({ target, at }: { target: Map<string, Box>; at: Frame }) {
  useCamera(target, at, ms());
  return null;
}

/** **The motion for `stop` at `shown` steps on `scene`**, or null while the scene is not the
 *  stop's layer (laid out ahead) or nothing plays. */
export function usePlayed(graph: Graph, scene: Scene, stop: Stop | null, on: string | null,
                          shown: number): Motion | null {
  const here = !!stop && scene.layer === on;
  const slide = useMemo(() => (here ? stage_slide(graph, scene, stop) : null),
                            [graph, scene, stop, here]);
  /** Where every node stands, and the frame, which the camera fits. */
  const target = useMemo(() => new Map<string, Box>([
    ...scene.nodes.map((n) => [n.id, box_of(n)] as const),
    ...(scene.frame ? [[FRAME, scene.frame] as const] : []),
  ]), [scene]);
  /** Only the nodes move: the frame is each diagram's own. */
  const moving = useMemo(() => new Map([...target].filter(([id]) => id !== FRAME)), [target]);
  const { drawn } = useMorph(moving, ms());
  const flow = !!on && !!diagram_kind(graph, on)
    && chain_of(graph, diagram_kind(graph, on)!).some((d) => d.id === "dataflow");
  return useMemo(() => {
    if (!slide) return null;
    /** The kit reads only the ids, builds and text of a slide. */
    const at = frame(slide as unknown as Slide, Math.min(shown, slide.builds.length));
    /** The stop's `fit`, where it has one, is what every step frames. */
    const framed = slide.focus.length ? { ...at, focus: slide.focus } : at;
    return { looks: lights(at, [...slide.nodes, ...slide.edges]), at: drawn, Lit: LitLine, flow,
             inside: <Camera target={target} at={framed} /> };
  }, [slide, shown, drawn, target, flow]);
}
