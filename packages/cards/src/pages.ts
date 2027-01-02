/** **Any site as a system**: its folders and pages as cards, one inside the other, and the links between its
 *  pages as lines, so a site without a system card can be explored like one with them. And any graph at all,
 *  made whole enough to draw. */

import type { Away, Entry, Line, Pages, System } from "./join.ts";
import { icon_of, ink_of, usual_icon, type Ink } from "./look.ts";
import type { Section } from "./read.ts";
import { slug } from "./text.ts";

/** A page by its address in the site, `/guide/start`; `links` are addresses in the same site, `size` its words,
 *  `sections` its headings with an opening line each, `folder` what the folder it opens is called (else the folder's own name: an index is often only "Overview"),
 *  `holds` how many of each kind of block it has, and `away` what it links to elsewhere, else those of `links` that are whole addresses. */
export type Page = { url: string; name: string; desc?: string; tags?: string[]; links?: string[]; size?: number; sections?: Section[]; folder?: string; holds?: Record<string, number>; away?: Away[] };

const bare = (url: string) => url.replace(/[?#].*$/, "").replace(/^\/+|\/+$/g, "");
const said = (part: string) => part.replace(/[-_]+/g, " ").replace(/^./, (c) => c.toUpperCase());
/** The words a page is drawn as large as: eased, so a short one is still seen. */
const words = (size = 0) => Math.sqrt(120 + size);
const blank = () => ({ inputs: [], outputs: [], maintains: [], tags: [], facts: [], body: "", sections: [], file: "", line: 0, kids: [] as string[] });

export function system_of_pages({ title, description, pages }: { title: string; description?: string; pages: readonly Page[] }): System {
  const by = new Map<string, Entry>();
  const ids = new Set<string>();
  const free = (path: string) => { const own = path ? slug(path.replace(/\//g, "-")) : "home"; let id = own; for (let n = 2; ids.has(id); n++) id = `${own}-${n}`; ids.add(id); return id; };
  const listed = new Map(pages.map((p) => [bare(p.url), p]));
  let turn = 0;
  const put = (path: string): Entry => {
    const had = by.get(path);
    if (had) return had;
    const up = path.includes("/") ? put(path.slice(0, path.lastIndexOf("/"))) : undefined;
    const p = listed.get(path);
    const ink: Ink = up?.ink ?? { colour: turn++ % 8 + 1 };
    const away = p?.away ?? (p?.links ?? []).filter((l) => /^https?:/.test(l)).map((url) => ({ url }));
    const card: Entry = { ...blank(), id: free(path), name: p?.name ?? said(path.split("/").at(-1)!), ink, icon: "data_document", is: "page", size: p?.size ?? 0, sections: [...p?.sections ?? []], tags: [...p?.tags ?? []],
      ...(p?.desc && { description: p.desc }), ...(p?.holds && { holds: p.holds }), ...(away.length && { away: [...away] }), ...(p && { page: path ? `${path}/` : "./" }), ...(up && { parent: up.id }) };
    by.set(path, card);
    if (up) {
      if (!up.kids.length) { const own = said(path.split("/").at(-2)!); up.name = listed.get(path.slice(0, path.lastIndexOf("/")))?.folder ?? (up.name.toLowerCase() === own.toLowerCase() ? up.name : own); }
      up.kids.push(card.id); up.icon = "role_folder";
    }
    return card;
  };
  for (const p of pages) put(bare(p.url));
  const lines: Line[] = [];
  for (const p of pages) for (const to of new Set((p.links ?? []).map(bare))) {
    const [a, b] = [by.get(bare(p.url))!, listed.has(to) ? by.get(to) : undefined];
    if (b && a !== b) lines.push({ from: a.id, to: b.id, label: "", kind: "link" });
  }
  return { version: 1, title, ...(description && { description }), cards: [...by.values()], lines, legend: [], tags: [], notes: [] };
}

/** How large each card is drawn on a map: by the words of all it holds, pages not yet fetched too. */
export function weights(cards: readonly Entry[]): Map<string, number> {
  const by = new Map(cards.map((c) => [c.id, c]));
  const out = new Map<string, number>();
  const weigh = (c: Entry): number => {
    const had = out.get(c.id);
    if (had !== undefined) return had;
    const kids = c.kids.flatMap((k) => by.get(k) ?? []);
    const unread = c.pages && !kids.some((k) => k.is === "page") ? c.pages.count * words() : 0;
    const held = kids.reduce((sum, k) => sum + weigh(k), unread);
    // A page is as long as it is, in however many sections
    const n = kids.some((k) => k.is !== "section") && held || unread || words(c.size);
    out.set(c.id, n);
    return n;
  };
  cards.forEach(weigh);
  return out;
}

/** The most a card names of the pages in it, and of the sites they link to. */
const TOP = 6;

/** What a card says of the pages in it before they are fetched: how many, the largest, by what each holds, and where they link to most. */
export function outline(pages: System): Pick<Pages, "count" | "top" | "away"> {
  const size = weights(pages.cards);
  const away = new Map<string, number>();
  for (const c of pages.cards) for (const { url } of c.away ?? []) { const name = url.replace(/^https?:\/\/(www\.)?/, "").split(/[/?#]/)[0]!; away.set(name, (away.get(name) ?? 0) + 1); }
  return { away: [...away].map(([name, count]) => ({ name, count })).sort((a, b) => b.count - a.count).slice(0, TOP), count: pages.cards.filter((c) => c.page).length,
    top: pages.cards.filter((c) => !c.parent).map((c) => ({ name: c.name, size: Math.round(size.get(c.id)!) })).sort((a, b) => b.size - a.size).slice(0, TOP) };
}

/** `pages` put inside the card `holder`, or at the top of a system that no one card holds. */
export function with_pages(system: System, holder: string | undefined, pages: System): System {
  const own = (id: string) => `${holder ?? ""}.${id}`;
  const held = pages.cards.map((c): Entry => { const { parent, ...rest } = c; const up = parent ? own(parent) : holder;
    return { ...rest, id: own(c.id), is: "page", ...(up && { parent: up }), kids: c.kids.map(own) }; });
  const top = held.filter((c) => c.parent === holder).map((c) => c.id);
  return { ...system, cards: [...system.cards.map((c) => c.id === holder ? { ...c, kids: [...c.kids, ...top] } : c), ...held],
    lines: [...system.lines, ...pages.lines.map((l) => ({ ...l, from: own(l.from), to: own(l.to) }))] };
}

/** **A graph from anywhere, as a system**: `cards` with a `name` or an `id`, and `lines` with `from` and `to`, are
 *  enough. A card the rest does not hold up (inside one that is not there, a line to nothing) is put right or
 *  left out. Null when it is no graph. */
export function graph_of(raw: unknown): System | null {
  const got = raw as { title?: unknown; description?: unknown; cards?: unknown; lines?: unknown } & Partial<System>;
  if (!got || typeof got !== "object" || !Array.isArray(got.cards)) return null;
  const text = (v: unknown) => typeof v === "string" ? v : "";
  const cards = new Map<string, Entry>();
  for (const c of got.cards as Record<string, unknown>[]) {
    const name = text(c?.["name"]) || text(c?.["id"]);
    const id = text(c?.["id"]) || slug(name);
    if (!name || cards.has(id)) continue;
    const list = (k: string) => Array.isArray(c[k]) ? c[k] as never[] : [];
    const { color, ...rest } = c;
    const ink = rest["ink"] as Ink | undefined ?? ink_of(color);
    cards.set(id, { ...blank(), ...rest, id, name, icon: icon_of(c["icon"]) ?? usual_icon(text(c["type"])) ?? "role_leaf", body: text(c["body"]),
      ...(ink && { ink }), kids: [], ...Object.fromEntries(["inputs", "outputs", "maintains", "tags", "facts", "sections"].map((k) => [k, list(k)])) } as Entry);
  }
  for (const c of cards.values()) {
    const above = new Set([c.id]);
    for (let at = c; at.parent; at = cards.get(at.parent)!) if (above.has(at.parent) || !cards.has(at.parent)) { delete at.parent; break; } else above.add(at.parent);
  }
  for (const c of cards.values()) if (c.parent) cards.get(c.parent)!.kids.push(c.id);
  const lines = (Array.isArray(got.lines) ? got.lines as Partial<Line>[] : []).filter((l) => l?.from !== l?.to && cards.has(l?.from ?? "") && cards.has(l?.to ?? ""))
    .map((l) => ({ ...l, label: text(l.label), kind: l.kind ?? "said" }) as Line);
  return { ...got, version: 1, title: text(got.title) || "System", cards: [...cards.values()], lines, legend: got.legend ?? [], tags: got.tags ?? [], notes: [] } as System;
}
