/** **What passes between cards, as a card of its own**: `docs`, `published sites`. One card gives it, another takes it, often in
 *  another system, so it is where the two meet. */
import { key, slug, thing, type Entry, type Line, type System } from "@mnd/cards";

/** The id of what is called `name`; no card's own can be like it. */
export const thing_id = (name: string): string => `~${slug(thing(name))}`;
export const is_thing = (id: string | null | undefined): boolean => !!id && id.startsWith("~");

export type Thing = { card: Entry; gives: string[]; takes: string[] };

/** All that is given or taken by a card of `core`, by id, in the order it is first named. */
export function things_in(core: System): Map<string, Thing> {
  const out = new Map<string, Thing>();
  const by = new Map(core.cards.map((c) => [c.id, c]));
  for (const c of core.cards) for (const [side, all] of [["takes", c.inputs], ["gives", c.outputs]] as const) for (const said of all) {
    const id = thing_id(said);
    if (id === "~") continue;
    if (!out.has(id)) out.set(id, { gives: [], takes: [], card: { id, name: thing(said), type: "passes between parts", icon: "data_document", inputs: [], outputs: [], maintains: [], tags: [], facts: [], body: "", sections: [], file: "", line: 0, kids: [] } });
    if (!out.get(id)![side].includes(c.id)) out.get(id)![side].push(c.id);
  }
  // One card may say who takes what it gives (`diagrams to MndSite`), and that one need not
  for (const l of core.flow ?? []) for (const said of l.label.split(", ")) {
    const t = out.get(thing_id(said));
    if (t && by.has(l.from) && by.has(l.to)) for (const [side, id] of [["gives", l.from], ["takes", l.to]] as const) if (!t[side].includes(id)) t[side].push(id);
  }
  // Said of a part, it is the part's; what holds that says it only in passing
  const holds = (a: string, b: string) => { for (let at = by.get(b)?.parent; at; at = by.get(at)?.parent) if (at === a) return true; return false; };
  for (const t of out.values()) for (const side of ["gives", "takes"] as const) t[side] = t[side].filter((id) => !t[side].some((o) => holds(id, o)));
  return out;
}

/** How a place has one: it takes it from outside, gives it, or its own parts pass it on. */
export type Side = "in" | "out" | "within";
export const SIDES: readonly (readonly [Side, string])[] = [["in", "Inputs"], ["out", "Outputs"], ["within", "Between parts"]];

/** Those given or taken in `of`, by the card or by one inside it, and how: as the card says, else as its parts do. Without `of`, in
 *  the whole system. */
export function things_of(core: System, all: ReadonlyMap<string, Thing>, of?: string): (Thing & { side: Side })[] {
  const by = new Map(core.cards.map((c) => [c.id, c]));
  const within = (id: string) => { for (let at: string | undefined = id; at; at = by.get(at)?.parent) if (at === of) return true; return !of; };
  const said = (names: readonly string[] | undefined) => new Set(names?.map(thing_id));
  const [takes, gives] = [said(by.get(of ?? "")?.inputs), said(by.get(of ?? "")?.outputs)];
  return [...all.values()].flatMap((t) => {
    const [taken, given] = [t.takes.some(within), t.gives.some(within)];
    if (!taken && !given) return [];
    const { id } = t.card;
    return [{ ...t, side: takes.has(id) ? "in" : gives.has(id) ? "out" : taken && given ? "within" : given ? "out" : "in" }];
  });
}

/** One of them between the cards that give it and those that take it. */
export function round({ card, gives, takes }: Thing, core: System): { cards: Entry[]; lines: Line[] } {
  const by = new Map(core.cards.map((c) => [c.id, c]));
  const line = (from: string, to: string, label: string): Line => { const ink = by.get(gives.includes(from) ? from : to)?.ink; return { from, to, label, kind: "data", ...(ink && { ink }) }; };
  return { cards: [...gives.flatMap((id) => by.get(id) ?? []), card, ...takes.filter((id) => !gives.includes(id)).flatMap((id) => by.get(id) ?? [])],
    lines: [...gives.map((id) => line(id, card.id, "gives")), ...takes.filter((id) => !gives.includes(id)).map((id) => line(card.id, id, "goes into"))] };
}

/** Whether a line says it carries it: a line may carry several. */
export const carries = (l: Line, id: string): boolean => l.kind === "data" && l.label.split(", ").some((x) => key(thing_id(x)) === key(id));
