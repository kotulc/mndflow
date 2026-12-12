/** `mnd presentation deck`: a model's presentation as an mndmap deck (views `deck_of`), laid out
 *  headless at the app's default landscape canvas, with libavoid loaded from disk. */

import { createRequire } from "node:module";
import { dirname, join } from "node:path";
import type { Graph, Id } from "@mnd/core";
import { deck_of, load_avoid, set_aspect, type Deck } from "@mnd/views";

/** The canvas decks are laid out for: the app's default landscape. */
const ASPECT = 1.6;

/** The deck, routed as the app routes it. */
export async function deck_file(graph: Graph, model: Id, name?: string): Promise<Deck> {
  const wasm = join(dirname(createRequire(import.meta.url).resolve("libavoid-js")), "libavoid.wasm");
  await load_avoid(wasm);
  set_aspect(ASPECT);
  return deck_of(graph, model, name);
}
