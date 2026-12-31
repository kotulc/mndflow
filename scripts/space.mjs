/** The example the app opens on (`apps/web/public/mndspace.json`): MndSpace as its own index tells of it, at the addresses it is published
 *  at. Run it with a space running: `npm run example:space -- http://localhost:4401` (in mndspace: `npm run space -- --port 4401`). */
import { writeFileSync } from "node:fs";
import { front, graph_of, with_pages } from "../packages/cards/src/index.ts";

const from = (process.argv[2] ?? "https://mndspace.io").replace(/\/*$/, "/");
/** Where each site is published, by its name; the rest are at their own address already. */
const LIVE = { mndflow: "https://kotulc.github.io/mndflow/", mndmap: "https://kotulc.github.io/mndmap/", mndsite: "https://kotulc.github.io/mndsite/" };
const HOME = "https://mndspace.io/";
const published = (text) => Object.entries(LIVE).reduce((t, [name, at]) => t.replaceAll(`${from}${name}/`, at), text).replaceAll(from, HOME);
const read = async (path) => { const r = await fetch(new URL(path, from)); if (!r.ok) throw new Error(`${path}: ${r.status}`); return JSON.parse(published(await r.text())); };

let system = graph_of(await read("api/system"));
// Other sites beside the home's card are no part of how the suite works
const home = system.home ?? front(system);
const own = new Set();
for (let grew = system.cards.filter((c) => c.id === home); grew.length; grew = system.cards.filter((c) => grew.some((g) => g.id === c.parent))) grew.forEach((c) => own.add(c.id));
const kept = (l) => own.has(l.from) && own.has(l.to);
const holders = system.cards.filter((c) => own.has(c.id) && c.pages);
if (!own.size) throw new Error("No card holds the rest there: is it MndSpace?");
system = { ...system, cards: system.cards.filter((c) => own.has(c.id)), lines: system.lines.filter(kept), flow: system.flow?.filter(kept) };
delete system.home;
// With its pages in it, so that nothing has to answer for them
for (const c of holders) {
  const pages = graph_of(await read(`api/pages?site=${c.id}`));
  const at = new URL(LIVE[c.id] ?? HOME);
  for (const p of pages.cards) if (p.page) p.page = new URL(p.page, at).href;
  system = with_pages(system, c.id, pages);
}
const bare = ({ file, line, body, ...c }) => Object.fromEntries(Object.entries({ ...c, ...(body && { body }) }).filter(([k, v]) => k !== "kids" && !(Array.isArray(v) && !v.length)));
writeFileSync(new URL("../apps/web/public/mndspace.json", import.meta.url), JSON.stringify({ ...system, cards: system.cards.map(bare), notes: undefined }) + "\n");
console.log(`apps/web/public/mndspace.json: ${system.cards.length} cards, ${system.lines.length} lines`);
