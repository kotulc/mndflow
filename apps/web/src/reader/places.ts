/** **Where there is to go in a system**: the ways each card can be drawn, and, for the library, the sites it is of and the
 *  drawings on each. All of it is worked out from the cards, so nobody draws or lists them. */
import { around, flow_of, front, layer, slug, type Entry, type System } from "@mnd/cards";
import { away_from } from "./away";
import { cards_of } from "./pages";
import { is_thing, things_in, things_of, type Side } from "./things";

/** How a card may be shown: how work moves through its parts, how they relate, all it connects to itself, wherever that is,
 *  what its pages are made of, where those link to elsewhere, and, where it holds nothing else, the links between them. */
export type View = "flow" | "relations" | "connections" | "pages" | "links" | "away";

export const VIEWS: Record<View, { name: string; says: string; title: (name: string) => string }> = {
  flow: { name: "Flow", says: "What goes in, what each part passes on, and what comes out", title: (n) => `How ${n} works` },
  relations: { name: "Relations", says: "Which parts depend on, build or show another", title: (n) => `How ${n} fits together` },
  connections: { name: "Connections", says: "Everything related to it, in this system or another, and what passes between them", title: (n) => `What ${n} connects to` },
  pages: { name: "Composition", says: "What it is made of: its pages, their sections and the blocks in them, the larger the longer", title: (n) => `What ${n} is made of` },
  links: { name: "Links", says: "Which page links to which", title: (n) => `How the pages of ${n} link` },
  away: { name: "Links out", says: "Which of its parts link to other sites, repositories and pages on the web", title: (n) => `Where ${n} links to` },
};

/** The ways to show what is inside `of`, the first of them where it opens; `core` is the system without its pages. */
export function views_of(system: System, core: System, of?: string): View[] {
  const holder = of ? system.cards.find((c) => c.id === of) : undefined;
  const pages = !!(holder ?? (of ? undefined : system))?.pages || system.cards.some((c) => c.parent === of && c.is);
  // What a site links to is said of it before its pages are read, and then by each of them
  const leads = pages && (!!(holder ?? system).pages?.away?.length || away_from(system, of).lines.length > 0);
  const made = pages ? ["pages" as const, ...(leads ? ["away" as const] : [])] : [];
  const joined = !!of && around(core, of).lines.length > 0 ? ["connections" as const] : [];
  // What passes between cards, and a card with nothing inside it, is shown among what it works with
  if (is_thing(of) || holder && !holder.kids.length && !pages) return ["connections"];
  if (!core.cards.some((c) => c.parent === of)) return !pages ? [] : [...made, ...system.lines.some((l) => l.kind === "link" && system.cards.find((c) => c.id === l.from)?.is) ? ["links" as const] : [], ...joined];
  const flow = !!flow_of(core, of);
  return [...(flow ? ["flow" as const] : []), ...(!flow || layer(core, of).lines.length ? ["relations" as const] : []), ...joined, ...made];
}

/** The card a system opens in: the one that holds all the rest, or the home of a network. */
export const opening = (core: System): string | undefined => front(core) ?? (core.cards.some((c) => c.id === core.home && c.kids.length) ? core.home : undefined);

/** A site, or a part of the system that stands for one: what the library lists at its left, with the drawings of it, the
 *  components it is made of, and what it takes and gives. */
export type Site = { id: string; title: string; text?: string; url?: string; drawings: Drawing[]; parts: Entry[]; things: { card: Entry; side: Side; says: string }[] };
export type Drawing = { id: string; of: string; view: View; title: string; text: string; count: string };

/** So many of a thing: `1 page`, `3 pages`. */
export const counted = (n: number, one: string) => `${n} ${one}${n === 1 ? "" : "s"}`;

/** The systems there are: the one it opens in, those inside that with an inside of their own, then the rest. `own`, the
 *  name of the site holding the app, comes first. */
export function systems_in(core: System, own?: string): Entry[] {
  const by = new Map(core.cards.map((c) => [c.id, c]));
  const at = opening(core);
  const held = (c: Entry) => c.kids.length > 0 || !!c.pages;
  const tops = core.cards.filter((c) => !c.parent && !c.outside && c.id !== at && held(c));
  const all = [...(at ? [by.get(at)!, ...by.get(at)!.kids.flatMap((k) => by.get(k) ?? []).filter(held)] : []), ...tops];
  return own ? all.sort((a, b) => Number(slug(b.name) === own) - Number(slug(a.name) === own)) : all;
}

/** What a network has to look at, site by site: `own`, the name of the one holding the app, first, then the one it opens in. */
export function sites_in(given: System, own?: string): Site[] {
  const core = cards_of(given);
  const by = new Map(core.cards.map((c) => [c.id, c]));
  const at = opening(core);
  const listed = systems_in(core, own);
  const ids = new Set(listed.map((c) => c.id));
  const drawn = (c: Entry): Drawing[] => views_of(given, core, c.id).map((view) => ({ id: `${c.id}/${view}`, of: c.id, view, title: VIEWS[view].title(c.name), text: VIEWS[view].says,
    count: view === "pages" ? counted(c.pages?.count ?? 0, "page") : view === "away" ? counted(c.pages?.away?.length ?? 0, "site") : view === "connections" ? counted(around(core, c.id).cards.length - 1, "connection") : counted(c.kids.length, "component") }));
  const things = things_in(core);
  // With the system each is in, for one that is on another shelf
  const names = (ids: string[], shelf: string) => ids.map((id) => by.get(id)!).map((c) => c.parent && c.parent !== at && c.parent !== shelf && c.id !== shelf ? `${c.name} in ${by.get(c.parent)!.name}` : c.name).join(", ");
  const inner = (c: Entry): Entry[] => c.kids.flatMap((k) => by.get(k) ?? []).flatMap((k) => [k, ...inner(k)]);
  // A part of a site with parts of its own is drawn on that site's shelf
  const deep = (c: Entry): Entry[] => c.kids.flatMap((k) => by.get(k) ?? []).filter((k) => k.kids.length && !ids.has(k.id)).flatMap((k) => [k, ...deep(k)]);
  return listed.map((c): Site => ({ id: c.id, title: c.name, ...(c.description && { text: c.description }), ...(c.url && { url: c.url }), drawings: [c, ...deep(c)].flatMap(drawn),
    // The home's own are the sites themselves, and theirs are on their own shelves
    parts: c.id === at ? c.kids.flatMap((k) => by.get(k) ?? []) : inner(c),
    things: things_of(core, things, c.id).map((t) => ({ card: t.card, side: t.side, says: [t.gives.length && `From ${names(t.gives, c.id)}`, t.takes.length && `${t.gives.length ? "to" : "Into"} ${names(t.takes, c.id)}`].filter(Boolean).join(" ") })) }));
}
