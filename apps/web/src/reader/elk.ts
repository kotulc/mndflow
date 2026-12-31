/** The layout engine, larger than all the rest, runs in a worker of its own and is fetched when there is first something to
 *  lay out: a map has nothing. */
import Engine from "elkjs/lib/elk-api.js";
import worker from "elkjs/lib/elk-worker.min.js?url";
import type { ELK } from "./place";

let engine: InstanceType<typeof Engine> | undefined;
export const elk = { layout: (graph, how) => (engine ??= new Engine({ workerUrl: worker })).layout(graph, how) } as ELK;
