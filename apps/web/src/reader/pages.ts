/** What a card holds that is no card itself: its pages, read when it is entered, and the parts of its own words. */
import { useEffect, useMemo, useRef, useState } from "react";
import { graph_of, slug, with_pages, type Entry, type System } from "@mnd/cards";

/** Whether a card can be gone into. */
export const opens = (c?: Entry): boolean => !!c && (c.kids.length > 0 || !!c.pages);

/** The system without the pages in it: what its diagrams are drawn of. */
export function cards_of(system: System): System {
  const page = new Set(system.cards.filter((c) => c.is === "page").map((c) => c.id));
  return !page.size ? system : { ...system, cards: system.cards.filter((c) => !page.has(c.id)).map((c) => c.kids.some((k) => page.has(k)) ? { ...c, kids: c.kids.filter((k) => !page.has(k)) } : c) };
}

/** A card written in several sections holds them like pages. */
export function with_sections(system: System): System {
  const held: Entry[] = [];
  const cards = system.cards.map((c) => {
    if (c.sections.length < 2 || c.pages || c.is) return c;
    const own = c.sections.map((s, i): Entry => ({ ...c, id: `${c.id}:${slug(s.title) || i}`, name: s.title, is: "page", icon: "role_note", parent: c.id, kids: [], tags: [], facts: [], inputs: [], outputs: [], maintains: [], sections: [],
      body: s.body, size: s.body.split(/\s+/).length }));
    for (const s of own) for (const k of ["type", "status", "description", "purpose", "deck", "url", "repo", "page"] as const) delete s[k];
    held.push(...own);
    return { ...c, kids: [...c.kids, ...own.map((s) => s.id)] };
  });
  return held.length ? { ...system, cards: [...cards, ...held] } : system;
}

const web = (at: string, from: string) => { try { const url = new URL(at, from); return /^https?:$/.test(url.protocol) ? url.href : null; } catch { return null; } };

async function read(at: string): Promise<System | null> {
  const got = graph_of(await fetch(at).then((r) => r.ok ? r.json() as unknown : null).catch(() => null));
  // Its own pages are named from its own address
  return got && { ...got, cards: got.cards.map((c) => ({ ...c, ...(c.page && { page: new URL(c.page, at).href }) })) };
}

/** `given`, with the pages of each card gone into so far. `wants` asks for one card's: its id, or "" for those no card
 *  holds. `lost` are those that could not be read. */
export function usePages(given: System, home: string): { system: System; wants: (id: string) => void; lost: Set<string> } {
  const [had, set_had] = useState<ReadonlyMap<string, System | null>>(new Map());
  const asked = useRef(new Set<string>());
  useEffect(() => { asked.current.clear(); set_had(new Map()); }, [given]);
  const whole = useMemo(() => with_sections(given), [given]);
  const system = useMemo(() => [...had].reduce((all, [id, pages]) => pages ? with_pages(all, id || undefined, pages) : all, whole), [whole, had]);
  const wants = (id: string) => {
    const held = id ? given.cards.find((c) => c.id === id)?.pages : given.pages;
    const at = held && web(held.at, home);
    if (!at || asked.current.has(id)) return;
    asked.current.add(id);
    void read(at).then((got) => set_had((all) => new Map(all).set(id, got)));
  };
  return { system, wants, lost: useMemo(() => new Set([...had].flatMap(([id, got]) => got ? [] : [id])), [had]) };
}
