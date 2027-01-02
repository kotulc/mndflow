/** **What a page is made of**: its sections as cards inside it, and how each kind of block in them is shown. */
import { slug, type Entry, type IconName, type Ink, type System } from "@mnd/cards";

/** Each kind of block, in the order it is told of. */
export const KINDS: Record<string, { name: string; icon: IconName; ink: Ink }> = {
  list: { name: "List", icon: "content_list", ink: { colour: 1 } },
  table: { name: "Table", icon: "role_table", ink: { colour: 2 } },
  code: { name: "Code", icon: "content_code", ink: { colour: 3 } },
  quote: { name: "Quote", icon: "content_quote", ink: { colour: 4 } },
  image: { name: "Image", icon: "content_image", ink: { colour: 5 } },
  gallery: { name: "Gallery", icon: "view_grid", ink: { colour: 5 } },
  video: { name: "Video", icon: "play", ink: { colour: 6 } },
  audio: { name: "Audio", icon: "about_feed", ink: { colour: 6 } },
  diagram: { name: "Diagram", icon: "role_flow", ink: { colour: 7 } },
  presentation: { name: "Presentation", icon: "about_slides", ink: { colour: 8 } },
  network: { name: "Network", icon: "about_hub", ink: { colour: 7 } },
  app: { name: "App", icon: "about_device", ink: { colour: 8 } },
  form: { name: "Form", icon: "content_row", ink: { colour: 4 } },
};

export type Holds = Record<string, number>;

/** The kinds of block held, those there is a look for, with how many of each. */
export const kinds_in = (holds?: Holds): [string, number][] => Object.keys(KINDS).flatMap((k) => holds?.[k] ? [[k, holds[k]!] as [string, number]] : []);

/** What each card's pages hold together, by its id: a page's own, and those of all the pages in it. */
export function gathered(cards: readonly Entry[]): Map<string, Holds> {
  const by = new Map(cards.map((c) => [c.id, c]));
  const out = new Map<string, Holds>();
  const gather = (c: Entry): Holds => {
    const had = out.get(c.id);
    if (had) return had;
    const all = { ...c.holds };
    for (const k of c.kids) { const kid = by.get(k); if (kid && kid.is !== "section") for (const [kind, n] of Object.entries(gather(kid))) all[kind] = (all[kind] ?? 0) + n; else if (kid) gather(kid); }
    out.set(c.id, all);
    return all;
  };
  cards.forEach(gather);
  return out;
}

/** The system with each page's sections as cards inside it, where it has more than one and holds no other page. */
export function sectioned(system: System): System {
  return { ...system, cards: system.cards.flatMap((page) => {
    if (page.is !== "page" || page.kids.length || page.sections.length < 2) return [page];
    const parts = page.sections.map((s, i): Entry => ({ ...page, id: `${page.id}§${i + 1}`, name: s.title, is: "section", icon: "content_text", parent: page.id, kids: [], sections: [], tags: [], size: s.size ?? 0, holds: s.holds ?? {},
      description: s.body, away: [], ...(page.page && { page: `${page.page}#${slug(s.title)}` }) }));
    return [{ ...page, kids: parts.map((p) => p.id) }, ...parts];
  }) };
}

/** What a composition is drawn of: the pages, and every card with pages in it, however deep. */
export function composed(system: System): Entry[] {
  const by = new Map(system.cards.map((c) => [c.id, c]));
  const held = new Set<string>();
  for (const c of system.cards) if (c.is || c.pages) for (let at: Entry | undefined = c; at && !held.has(at.id); at = at.parent ? by.get(at.parent) : undefined) held.add(at.id);
  return system.cards.filter((c) => held.has(c.id));
}
