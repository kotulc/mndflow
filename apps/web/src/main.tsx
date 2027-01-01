/** The app's one page: what there is to draw, gathered. The network's index has every site's cards; without one, the suite as
 *  it was when the app was built stands in for it, or the cards of the site holding the app where that is no part of it. */
import { createRoot } from "react-dom/client";
import { front, graph_of, slug } from "@mnd/cards";
import { App } from "./App";
import { held } from "mndmap/library";
import { contents_from } from "./reader/contents";
import { elk } from "./reader/elk";
import { system_at, system_from, type Shown } from "./reader/systems";
import "mndmap/theme.css";
import "mndmap/library.css";
import "./reader/reader.css";

const SOON = 6000;
const suite = async (): Promise<Shown> => ({ system: graph_of(await fetch(new URL("mndspace.json", document.baseURI)).then((r) => r.json()))!, home: "https://mndspace.io/" });
const said = async (at: string) => fetch(at, { signal: AbortSignal.timeout(SOON) }).then((r) => r.ok ? r.json() as Promise<{ title?: unknown }> : null).catch(() => null);

async function network(own?: string): Promise<Shown> {
  const all = held.hub && await system_from(new URL("api/system", held.hub).href, SOON);
  if (all) return all;
  const usual = await suite();
  if (!own || usual.system.cards.some((c) => slug(c.name) === own)) return usual;
  const mine = await system_from(new URL("system.json", held.site!).href, SOON);
  return mine && front(mine.system) ? mine : usual;
}

void (async () => {
  const title = held.site && (await said(new URL("mnd.json", held.site).href))?.title;
  const own = typeof title === "string" ? slug(title) : undefined;
  const asked = new URLSearchParams(location.search).get("system");
  // A hub named in the address has its own
  const listed = asked ? /\/api\/system$/.test(asked) && new URL("content", new URL(asked, location.href)) : held.hub && new URL("api/content", held.hub);
  const [all, contents, first] = await Promise.all([network(own), listed ? contents_from(listed.href, SOON) : null, asked ? system_at(new URL(asked, location.href).href) : undefined]);
  createRoot(document.getElementById("root")!).render(<App network={all} contents={contents} {...(own && { own })} first={first} elk={elk} />);
})();
