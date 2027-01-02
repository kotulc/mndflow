/** **Where a place links to**: each of its parts that links out, and what it links to: another site there is a card of, by that
 *  card, and any other by its address, `github.com`, as a card of its own. */
import type { Entry, Line, System } from "@mnd/cards";

/** A link out, and the page it is on. */
export type Link = { url: string; name?: string; on: Entry };
/** What is drawn, and the links to each place elsewhere, by its id. */
export type Out = { cards: Entry[]; lines: Line[]; links: ReadonlyMap<string, Link[]> };

/** The most places drawn; the rest are one card. */
const MOST = 12;
const REST = "@";

/** Whether an id is that of a place elsewhere; no card's own can be like it. */
export const is_away = (id: string | null | undefined): boolean => !!id && id.startsWith("@");

/** A link's address as it is read: `github.com/kotulc`. */
export const short_url = (url: string): string => url.replace(/^https?:\/\/(www\.)?/, "").replace(/\/$/, "");
const host_of = (url: string) => short_url(url).split(/[/?#]/)[0]!;

const many = (n: number) => n === 1 ? "1 link" : `${n} links`;
const names = (links: readonly Link[]) => [...new Set(links.map((l) => l.name || short_url(l.url)))];

export function away_from(system: System, of?: string): Out {
  const by = new Map(system.cards.map((c) => [c.id, c]));
  const above = (c: Entry) => { const out = [c]; for (let at = c; at.parent && by.has(at.parent); at = by.get(at.parent)!) out.push(by.get(at.parent)!); return out; };
  // The longest address first: a site may stand inside another's
  const sites = system.cards.filter((c) => c.pages && c.url).sort((a, b) => b.url!.length - a.url!.length);
  const links = new Map<string, Link[]>();
  const counts = new Map<string, Map<string, number>>();
  for (const page of system.cards) for (const a of page.away ?? []) {
    const up = above(page);
    const at = of ? up.findIndex((c) => c.id === of) : up.length;
    if (at < 0) continue;
    // The part it is in, or the page itself where that is what is shown
    const from = up[Math.max(0, at - 1)]!;
    const site = sites.find((s) => `${a.url.replace(/\/?$/, "/")}`.startsWith(s.url!.replace(/\/?$/, "/")));
    if (site && (site.id === of || site === up.find((c) => c.pages))) continue;
    const to = site?.id ?? `@${host_of(a.url)}`;
    links.set(to, [...links.get(to) ?? [], { ...a, on: page }]);
    counts.set(to, (counts.get(to) ?? new Map<string, number>()).set(from.id, (counts.get(to)?.get(from.id) ?? 0) + 1));
  }
  // Those most parts link to stay, and the rest are told of together
  const hosts = [...links.keys()].filter(is_away).sort((a, b) => counts.get(b)!.size - counts.get(a)!.size || links.get(b)!.length - links.get(a)!.length);
  const rest = hosts.length > MOST + 1 ? hosts.slice(MOST) : [];
  if (rest.length) {
    links.set(REST, rest.flatMap((id) => links.get(id)!));
    const all = new Map<string, number>();
    for (const id of rest) { for (const [from, n] of counts.get(id)!) all.set(from, (all.get(from) ?? 0) + n); links.delete(id); counts.delete(id); }
    counts.set(REST, all);
  }
  const card = (id: string): Entry => by.has(id) ? { ...by.get(id)!, kids: [] } : { id, name: id === REST ? `${rest.length} more sites` : id.slice(1), type: "elsewhere on the web", icon: "about_globe", description: names(links.get(id)!).slice(0, 4).join(", "),
    inputs: [], outputs: [], maintains: [], tags: [], facts: [], body: "", sections: [], file: "", line: 0, kids: [], ...(id !== REST && { url: `https://${id.slice(1)}/` }) };
  // A part shows which of its pages do
  const leads = new Set([...links.values()].flatMap((all) => all.flatMap((l) => above(l.on).map((c) => c.id))));
  const froms = system.cards.filter((c) => [...counts.values()].some((n) => n.has(c.id))).map((c) => ({ ...c, kids: c.kids.filter((k) => leads.has(k)) }));
  return { links, cards: [...new Map([...froms, ...[...links.keys()].filter((id) => !froms.some((c) => c.id === id)).map(card)].map((c) => [c.id, c])).values()],
    lines: [...counts].flatMap(([to, n]) => [...n].filter(([from]) => from !== to).map(([from, k]): Line => { const ink = by.get(from)?.ink; return { from, to, label: many(k), kind: "link", ...(ink && { ink }) }; })) };
}
