/** **Everything a network holds**: its pages, posts and media, and what each has to do with the others, as its hub lists them
 *  (`api/content`), and where each stands on the map: round its own site, near what it goes with. */
import { forceCollide, forceLink, forceManyBody, forceSimulation, forceX, forceY, type SimulationNodeDatum } from "d3-force";
import { packSiblings } from "d3-hierarchy";
import type { IconName, Ink } from "@mnd/cards";
import { web } from "./marks";

export type Kind = "page" | "post" | "presentation" | "diagram" | "image" | "video" | "audio";
export type Held = { id: string; kind: Kind; title: string; text?: string; url?: string; page?: string; date?: string; tags: string[]; site: number };
/** `out` and `back`, how a line reads from either end. */
export type Relation = { name: string; out: string; back: string };
export type Contents = { title: string; sites: { name: string; title: string; url: string }[]; items: Held[]; relations: Relation[]; lines: { from: string; to: string; relation: string }[] };

export const KINDS: Record<Kind, { one: string; many: string; icon: IconName; ink: Ink }> = {
  page: { one: "Page", many: "Pages", icon: "data_document", ink: { colour: 1 } },
  post: { one: "Post", many: "Posts", icon: "about_clock", ink: { colour: 2 } },
  presentation: { one: "Presentation", many: "Presentations", icon: "about_slides", ink: { colour: 3 } },
  diagram: { one: "Diagram", many: "Diagrams", icon: "about_graph", ink: { colour: 4 } },
  image: { one: "Image", many: "Images", icon: "content_image", ink: { colour: 5 } },
  video: { one: "Video", many: "Videos", icon: "play", ink: { colour: 6 } },
  audio: { one: "Audio", many: "Audio", icon: "about_device", ink: { colour: 7 } },
};
const SAID: Record<string, [string, string]> = { links: ["Links to", "Linked from"], shows: ["Shows", "Shown on"], holds: ["Holds", "Held in"] };

/** What the hub lists, or null where it lists nothing that can be drawn. */
export async function contents_from(from: string, wait: number): Promise<Contents | null> {
  return contents_of(await fetch(from, { signal: AbortSignal.timeout(wait) }).then((r) => r.ok ? r.json() as unknown : null).catch(() => null));
}

/** The same, from the list itself. What is not understood is left out. */
export function contents_of(given: unknown): Contents | null {
  const got = given as { title?: unknown; sites?: Contents["sites"]; items?: (Omit<Held, "id" | "tags"> & { tags?: string[] })[]; relations?: string[]; lines?: [number, number, number][] } | null;
  if (!Array.isArray(got?.items) || !got.items.length || !Array.isArray(got.sites)) return null;
  const sites = got.sites;
  const ids = new Set<string>();
  const places = got.items.map((i): Held | null => {
    if (!Object.hasOwn(KINDS, i.kind) || !sites[i.site]) return null;
    const at = web(i.url) ? i.url : `${i.page ?? ""}#${i.title}`;
    // One picture may be on two pages under two names
    let id = at;
    for (let n = 2; ids.has(id); n++) id = `${at}~${n}`;
    ids.add(id);
    return { ...i, id, title: String(i.title), tags: i.tags ?? [] };
  });
  const relations = (got.relations ?? []).map((name): Relation => ({ name, out: SAID[name]?.[0] ?? name, back: SAID[name]?.[1] ?? `${name}, from` }));
  const lines = (got.lines ?? []).flatMap(([from, to, r]) => places[from] && places[to] && relations[r] ? [{ from: places[from].id, to: places[to].id, relation: relations[r].name }] : []);
  return { title: String(got.title ?? "Network"), sites, items: places.filter((i) => i !== null), relations, lines };
}

/** Whether all the words typed are in it. */
export function says(item: Held, typed: string): boolean {
  const all = [item.title, item.text, ...item.tags].join(" ").toLowerCase();
  return typed.toLowerCase().split(/\s+/).every((w) => all.includes(w));
}


/** How large an item is drawn, and the room it keeps about it. */
export const SIZE = 44;
const ROOM = 46;

export type Spot = { x: number; y: number };
type Body = SimulationNodeDatum & { id: string; site: number };

/** Where each item stands, and the ring round each site. The same list is always placed the same way. */
export function spread({ sites, items, lines }: Contents): { spots: Map<string, Spot>; rings: (Spot & { r: number })[] } {
  const many = sites.map((_, n) => items.filter((i) => i.site === n).length);
  const homes = packSiblings(many.map((n) => ({ r: 60 + Math.sqrt(n) * ROOM * 1.35 })));
  const bodies = items.map((i): Body => ({ id: i.id, site: i.site }));
  const by = new Map(bodies.map((b) => [b.id, b]));
  const near = lines.filter((l) => by.get(l.from)!.site === by.get(l.to)!.site).map((l) => ({ source: l.from, target: l.to, pull: l.relation === "links" ? .05 : .5 }));
  forceSimulation(bodies)
    .force("x", forceX<Body>((b) => homes[b.site]!.x).strength(.12)).force("y", forceY<Body>((b) => homes[b.site]!.y).strength(.12))
    .force("lines", forceLink<Body, typeof near[number]>(near).id((b) => b.id).distance(ROOM * 2).strength((l) => l.pull))
    .force("apart", forceManyBody().strength(-60).distanceMax(400)).force("room", forceCollide(ROOM).iterations(2))
    .stop().tick(200);
  const spots = new Map(bodies.map((b) => [b.id, { x: b.x!, y: b.y! }]));
  const rings = sites.map((_, n) => {
    const own = bodies.filter((b) => b.site === n);
    const [x, y] = own.length ? [own.reduce((sum, b) => sum + b.x!, 0) / own.length, own.reduce((sum, b) => sum + b.y!, 0) / own.length] : [homes[n]!.x, homes[n]!.y];
    return { x, y, r: Math.max(60, ...own.map((b) => Math.hypot(b.x! - x, b.y! - y))) + ROOM };
  });
  return { spots, rings };
}
