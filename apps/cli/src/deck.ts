/** `mnd presentation deck`: a model's presentation as an mndmap deck (design.md *Architecture*:
 *  mndflow lays out, mndmap plays). A stop is a slide drawing what the stop shows — its diagram,
 *  else the model's treemap with the stop's boxes open — laid out and routed as the app does;
 *  each step is a build ringing what it lights. */

import { createRequire } from "node:module";
import { dirname, join } from "node:path";
import { diagram_kind, path, presentations_of, type Graph, type Id, type Stop } from "@mnd/core";
import { drawing_of, layer_map, layer_scene, load_avoid, opened, set_aspect,
         type Drawing } from "@mnd/views";

/** The canvas decks are laid out for: the app's default landscape. */
const ASPECT = 1.6;

type Build = { mark: string[]; text: string };
type Slide = Omit<Drawing, "lines"> & { title: string; text: string; builds: Build[]; focus?: string[] };
export type Deck = { title: string; pace?: number; slides: Slide[] };

/** **The nearest drawn**: the block itself where the drawing has it, else its closest holder that
 *  is drawn (a part inside a closed treemap box rings the box). */
function drawn_as(graph: Graph, id: Id, drawing: Drawing): Id | null {
  const ids = new Set(drawing.nodes.map((n) => n.id));
  return [...path(graph, id)].reverse().map((b) => b.id).find((b) => ids.has(b)) ?? null;
}

/** What a step lights: its line where the drawing has it, else both ends (a treemap draws no
 *  lines); a marked block, or its nearest drawn holder. */
function lit(graph: Graph, step: NonNullable<Stop["steps"]>[number], drawing: Drawing): string[] {
  if (step.relation) {
    const line = drawing.lines[step.relation];
    if (line) return [line];
    const r = graph.edges[step.relation];
    return r ? [r.from, r.to].map((id) => drawn_as(graph, id, drawing)).filter((x): x is Id => !!x)
      : [];
  }
  const at = step.mark ? drawn_as(graph, step.mark, drawing) : null;
  return at ? [at] : [];
}

/** **One stop as a slide**: what it shows, laid out; its summary the slide's line; a build per
 *  step; its `fit` the camera's focus. */
async function slide_of(graph: Graph, model: Id, stop: Stop): Promise<Slide> {
  const on = stop.show ?? model;
  const scene = diagram_kind(graph, on)
    ? await layer_scene(graph, on, "internal")
    : layer_map(graph, on, stop.open ?? opened(graph, on, model));
  const { lines, ...drawing } = drawing_of(graph, scene);
  const builds = (stop.steps ?? []).map((t) => ({ mark: lit(graph, t, { ...drawing, lines }),
                                                  text: t.text }));
  const focus = (stop.fit ?? []).map((id) => drawn_as(graph, id, { ...drawing, lines }))
    .filter((x): x is Id => !!x);
  return { title: stop.title, text: stop.summary, ...drawing, builds,
           ...(focus.length ? { focus } : {}) };
}

/** **A model's presentation as a deck**: the one named, else its first. A stop leading `into`
 *  another tour is a slide like any other; the tour it leads into is not followed (mndmap's
 *  `into` waits). */
export async function deck_of(graph: Graph, model: Id, name?: string): Promise<Deck> {
  const all = presentations_of(graph, model);
  const p = name ? all.find((x) => x.name === name) : all[0];
  if (!p) throw new Error(name ? `no presentation called "${name}": ${all.map((x) => x.name)
    .join(", ") || "none"}` : "the model has no presentation");
  const wasm = join(dirname(createRequire(import.meta.url).resolve("libavoid-js")), "libavoid.wasm");
  await load_avoid(wasm);
  set_aspect(ASPECT);
  const slides: Slide[] = [];
  for (const stop of p.stops) slides.push(await slide_of(graph, model, stop));
  return { title: p.name, ...(p.pace !== undefined ? { pace: p.pace } : {}), slides };
}
