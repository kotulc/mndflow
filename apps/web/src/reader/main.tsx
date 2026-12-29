/** The reader alone, for a site to carry (`scripts/release-reader.mjs`): the system at `?system=`, else the
 *  `system.json` over the folder it is served from. With `?wide=`, that wider system is drawn in its place where
 *  it answers soon and this site is its home: a network's, in which each card is told of by its own site. */
import { createRoot } from "react-dom/client";
import ELK from "elkjs/lib/elk-api.js";
import elk_worker from "elkjs/lib/elk-worker.min.js?url";
import { front, graph_of } from "@mnd/cards";
import { Reader } from "./Reader";
import "mndmap/theme.css";
import "@mnd/theme/crumbs.css";
import "./reader.css";

const asked = new URLSearchParams(location.search);
const at = new URL(asked.get("system") ?? "../system.json", location.href);
const wide = asked.get("system") ? null : asked.get("wide");
const SOON = 2500;
const load = async (from: URL, signal?: AbortSignal) => {
  const got = graph_of(await fetch(from, { ...(signal && { signal }) }).then((r) => r.ok ? r.json() as unknown : null).catch(() => null));
  // Its own pages are named from its own address, which the drawing may not be at
  return got && { ...got, cards: got.cards.map((c) => c.deck && !/^\w+:/.test(c.deck) ? { ...c, deck: new URL(c.deck, from).href } : c) };
};
/** The layout engine, larger than all the rest, is fetched when there is first something to lay out: a map has nothing. */
let engine: InstanceType<typeof ELK> | undefined;
const elk: Pick<InstanceType<typeof ELK>, "layout"> = { layout: (graph, how) => (engine ??= new ELK({ workerUrl: elk_worker })).layout(graph, how) };
const root = createRoot(document.getElementById("root")!);
const lost = (why: string) => root.render(<p className="rd-lost">{why}</p>);

void (async () => {
  if (!/^https?:$/.test(at.protocol)) return lost("That is not a system's address");
  const far = wide ? new URL(wide, location.href) : null;
  const [own, all] = await Promise.all([load(at), far && /^https?:$/.test(far.protocol) ? load(far, AbortSignal.timeout(SOON)) : null]);
  // Only where this site is the network's home, and its index has read these cards
  const hub = own && front(own);
  const whole = all && own && hub && hub === (all.home ?? front(all)) && own.cards.every((c) => c.outside || all.cards.some((o) => o.id === c.id));
  const got = whole ? all : own;
  if (!got) return lost(`No system cards were found at ${at.href}`);
  document.title = got.title;
  root.render(<Reader system={got} home={whole ? far!.href : at.href} elk={elk} />);
})();
