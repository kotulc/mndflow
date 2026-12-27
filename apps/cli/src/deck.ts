/** `mnd presentation deck`: a model's presentation as an mndmap deck (views `deck_of`, laid out
 *  at the deck's own canvas), with libavoid loaded from disk. */

import { createRequire } from "node:module";
import { dirname, join } from "node:path";
import type { Graph, Id } from "@mnd/core";
import { deck_of, load_avoid, type Deck } from "@mnd/views";

/** The deck, routed as the app routes it. */
export async function deck_file(graph: Graph, model: Id, name?: string): Promise<Deck> {
  const wasm = join(dirname(createRequire(import.meta.url).resolve("libavoid-js")), "libavoid.wasm");
  await load_avoid(wasm);
  return deck_of(graph, model, name);
}
