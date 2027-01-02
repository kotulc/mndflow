/** **Cards joined into a system**: names settled, lines drawn, looks given, and what is missing said.
 *  A system is plain data (`system.json`), read by the diagram, the deck, the site and the index alike. */

import type { IconName, Status } from "@mnd/glyphs";
import { color_hint, icon_hint, icon_of, ink_of, PLAIN_LOOK, rule_for, status_of, USUAL_FACE, usual_icon, type Ink, type Look, type Rule, type Shown } from "./look.ts";
import { no_relation, relation_of, STANDARD, type Relation } from "./relations.ts";
import { VERBS, type Card, type Said } from "./read.ts";
import { items, key, line, nearest, slug, thing } from "./text.ts";

/** A card in its system: its look, the card it is inside, and those inside it. `outside`: named by the
 *  others, with no card of its own. */
export type Entry = Omit<Card, "relations" | "color" | "status" | "icon" | "part_of" | "contains"> & {
  icon: IconName; ink?: Ink; status?: Status; parent?: string; kids: string[]; outside?: true;
  /** Its page, from the system's own address, where a site publishes one. */
  page?: string;
  /** A page of the card it is inside, or a section of a page, and no card itself, and its length in words; on a card, what pages it has. */
  is?: "page" | "section"; size?: number; pages?: Pages;
  /** On a page or a section of one: how many of each kind of block it is made of, such as `table`; and the places elsewhere a page links to. */
  holds?: Record<string, number>; away?: Away[];
  /** How many slides the walk through what it holds has, for a tool that plays one; `deck` is a page of its author's. */
  slides?: number;
};

/** A link that leads out of the site. */
export type Away = { url: string; name?: string };

/** A card's pages before they are read: how many, the largest by name, the sites they link to most (`away`), and the system they are (`system_of_pages`),
 *  at an address from the system's own. */
export type Pages = { at: string; count: number; top: { name: string; size: number }[]; away?: { name: string; count: number }[] };

/** How two cards are joined: `said`, a relation one of them states; `data`, what one gives and the other
 *  takes; `mention`, one named in the other's words; `link`, a page of one linking to a page of the other. `type` is
 *  the relation it is one of, and `ink` that one's colour. */
export type Line = { from: string; to: string; label: string; kind: "said" | "data" | "mention" | "link"; type?: string; ink?: Ink;
  /** Every relation it is of, where it is of more than one. */
  types?: string[] };

/** What a colour or a status in the system means; `line`, the relation the row is about, and `text`, what that means. */
export type Key = { name: string; text?: string; ink?: Ink; status?: Status; line?: string };

/** `error`: it cannot be published so. `advice`: it can, and would say more. */
export type Note = { level: "error" | "advice"; card?: string; file?: string; line?: number; text: string };

export type System = { version: 1; title: string; description?: string; cards: Entry[]; lines: Line[]; legend: Key[]; tags: { name: string; ink: Ink }[]; notes: Note[];
  /** What passes from card to card, whether or not a relation draws it: what `flow_of` follows. */
  flow?: Line[];
  /** Where a site explores the cards, from the system's own address; `reader`, what draws them in a frame on any page. */
  explorer?: string; reader?: string;
  /** The card a drawing of many sites opens inside. */
  home?: string;
  /** Its pages, where no one card holds the rest to have them. */
  pages?: Pages;
  /** The relations its author defined, for an index to draw every site's lines by, and what a card's face shows. */
  relations?: Relation[]; show?: Shown[] };

/** The longest a description is, in letters, before it no longer fits a card. */
const LONG = 200;
const NEAR = 12;

export function join(cards: readonly Card[], look: Look = PLAIN_LOOK, { title = "System", description = "" } = {}): System {
  const rules = look.relations ?? STANDARD;
  const notes: Note[] = look.problems.map((text) => ({ level: "error" as const, text }));
  const at = (c: Card) => ({ card: c.name, file: c.file, line: c.line });
  const error = (c: Card, text: string) => notes.push({ level: "error", ...at(c), text });
  const advise = (c: Card, text: string) => notes.push({ level: "advice", ...at(c), text });

  // The cards by name; the first of two alike is kept
  const by = new Map<string, Card>();
  const own: Card[] = [];
  for (const c of cards) {
    const twin = by.get(key(c.name)) ?? own.find((o) => o.id === c.id);
    if (twin) { error(c, `there is already a card called ${twin.name}, in ${twin.file} line ${twin.line}. Give this one its own name, or remove it`); continue; }
    own.push(c);
    by.set(key(c.name), c);
  }
  for (const c of own) if (!by.has(key(c.id))) by.set(key(c.id), c);
  const names = own.map((c) => c.name);
  const outside = new Map<string, Card>();
  const find = (name: string) => by.get(key(name)) ?? outside.get(key(name));
  const beyond = (name: string, from: Card) => {
    const card: Card = { id: slug(name), name: line(name), type: "external", inputs: [], outputs: [], maintains: [], tags: [], contains: [], relations: [], facts: [], body: "", sections: [], file: from.file, line: from.line };
    outside.set(key(name), card);
    return card;
  };

  // Nesting, said by the part or by what holds it
  const parent = new Map<string, string>();
  const put = (c: Card, holder: Card, by: Card) => {
    const had = parent.get(c.id);
    if (had && had !== holder.id) return error(by, `${c.name} is inside ${own.find((o) => o.id === had)!.name} already. A card is inside one other`);
    let up: string | undefined = holder.id;
    while (up && up !== c.id) up = parent.get(up);
    if (up === c.id) error(by, by === c ? `it is part of ${holder.name}, which is part of it` : `it contains ${c.name}, which is part of what contains it`);
    else parent.set(c.id, holder.id);
  };
  for (const c of own) {
    for (const [name, how] of [...(c.part_of ? [[c.part_of, "is part of"]] : []), ...c.contains.map((n) => [n, "contains"])] as [string, string][]) {
      const other = by.get(key(name));
      const near = nearest(name, names);
      if (!other) error(c, `it ${how} "${name}", and there is no such card.${near ? ` Did you mean ${near}?` : ""}`);
      else if (how === "contains") put(other, c, c); else put(c, other, c);
    }
  }
  const within = (a: string, b: string) => { for (let u: string | undefined = a; u; u = parent.get(u)) if (u === b) return true; return false; };

  const lines: Line[] = [];
  const flow: Line[] = [];
  const add = (from: Card, to: Card, label: string, kind: Line["kind"]) => {
    // One worked out counts where a relation is found that way
    if (from === to || kind !== "said" && !relation_of(rules, label, kind)) return;
    const had = lines.find((l) => l.from === from.id && l.to === to.id);
    if (!had) lines.push({ from: from.id, to: to.id, label: line(label), kind });
    // What passes between two says more than that one uses the other
    else if (label && (!had.label || had.label === "uses" && kind === "data")) Object.assign(had, { label: line(label), kind: had.label ? kind : had.kind });
    else if (label === "uses" && had.kind === "data") return;
    else if (label && !had.label.split(", ").includes(line(label))) had.label = `${had.label}, ${line(label)}`;
  };

  /** Who a relation names, and in what words: `plays MndMap` is MndMap, `plays`. */
  const settle = (c: Card, said: Said): { to: Card; label: string } | null => {
    const whole = find(said.to);
    if (whole) return { to: whole, label: said.label };
    const words = said.to.split(/\s+/);
    for (let n = words.length - 1; n > 0; n--) {
      const [last, first] = [find(words.slice(-n).join(" ")), find(words.slice(0, n).join(" "))];
      if (last) return { to: last, label: [said.label, words.slice(0, -n).join(" ")].filter(Boolean).join(" ") };
      if (first) return { to: first, label: [said.label, words.slice(n).join(" ").replace(/^[(:–—-]+\s*|\)$/g, "")].filter(Boolean).join(" ") };
    }
    const verb = said.label ? undefined : [...VERBS].sort((a, b) => b.length - a.length).find((v) => said.to.toLowerCase().startsWith(`${v} `));
    const name = verb ? said.to.slice(verb.length + 1) : said.to;
    const near = nearest(name, names) ?? (verb ? undefined : nearest(words.at(-1)!, names));
    if (near) { error(c, `it relates to "${name}", and there is no such card. Did you mean ${near}?`); return null; }
    return { to: beyond(name, c), label: said.label || verb || "" };
  };

  // Relations, as stated
  for (const c of own) for (const said of c.relations) {
    const got = settle(c, said);
    if (got) said.back ? add(got.to, c, got.label, "said") : add(c, got.to, got.label, "said");
  }
  // A fact whose every word is a card's name is a relation, whatever its key: `watches: MndSite, MndMap`
  // One under a relation's own name is that relation, though a card it names is not there
  const facts = new Map(own.map((c) => [c, c.facts.filter((f) => {
    if (look.relations && relation_of(rules, f.name, "said")) {
      for (const n of items(f.value)) { const got = settle(c, { to: n, label: f.name }); if (got) add(c, got.to, got.label, "said"); }
      return false;
    }
    const named = items(f.value).map((n) => by.get(key(n)));
    if (!named.length || named.some((n) => !n)) return true;
    for (const n of named) add(c, n!, f.name, "said");
    return false;
  })]));

  // What one gives and another takes; `search requests from MndSite` says who
  const split = (text: string, word: string) => {
    const cut = new RegExp(`^(.+?)\\s+${word}\\s+(.+)$`, "i").exec(text);
    const who = cut && find(cut[2]!);
    return who ? { what: cut![1]!, who } : { what: text };
  };
  const pass = (from: Card, to: Card, what: string) => {
    if (within(from.id, to.id) || within(to.id, from.id)) return;
    if (!flow.some((l) => l.from === from.id && l.to === to.id && key(l.label) === key(what))) flow.push({ from: from.id, to: to.id, label: thing(what), kind: "data" });
    add(from, to, thing(what), "data");
  };
  const lists = new Map(own.map((c) => {
    const inputs = c.inputs.map((i) => split(i, "from"));
    const outputs = c.outputs.map((o) => split(o, "to"));
    for (const i of inputs) if (i.who) pass(i.who, c, i.what);
    for (const o of outputs) if (o.who) pass(c, o.who, o.what);
    return [c, { inputs, outputs }] as const;
  }));
  for (const [from, { outputs }] of lists) for (const o of outputs) if (!o.who) for (const [to, { inputs }] of lists) {
    if (from !== to && inputs.some((i) => !i.who && key(thing(i.what)) === key(thing(o.what)))) pass(from, to, o.what);
  }

  // One named in another's words, where nothing else joins the two. A plain word ("orders") has to be written
  // as the name is; a name like MndSpace is itself in any case
  const said_of = (c: Card) => [c.description, c.purpose, ...c.inputs, ...c.outputs, ...c.maintains, c.body, ...c.sections.map((s) => s.body)].join("\n");
  for (const c of own) for (const o of own) {
    if (o === c || within(c.id, o.id) || within(o.id, c.id) || lines.some((l) => l.from === c.id && l.to === o.id || l.from === o.id && l.to === c.id)) continue;
    const spelt = o.name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    if (new RegExp(`(?<![\\p{L}\\p{N}])${spelt}(?![\\p{L}\\p{N}])`, /[\p{Ll}\d]\p{Lu}|\s/u.test(o.name) ? "iu" : "u").test(said_of(c))) add(c, o, "", "mention");
  }

  // Looks
  const all = [...own, ...outside.values()];
  const tops = own.filter((c) => !parent.has(c.id));
  // Those with a file of their own, whichever card holds them, are told apart as the top ones are
  const apart = own.filter((c) => { const up = parent.get(c.id); return !up || own.find((o) => o.id === up)!.file !== c.file; });
  const types = [...new Set(own.filter((c) => c.type).map((c) => key(c.type!)))];
  const how = look.by ?? (look.types.some((r) => r.ink) || types.length > 1 && types.length < own.length ? "type" : look.tags.some((r) => r.ink) ? "tag" : "card");
  const turn = (i: number): Ink => ({ colour: i % 8 + 1 });
  // A type no rule colours takes the next identity no rule has
  const taken = new Set([...look.types].flatMap((r) => r.ink && "colour" in r.ink ? [r.ink.colour] : []));
  const free = [1, 2, 3, 4, 5, 6, 7, 8].filter((n) => !taken.has(n));
  const loose = types.filter((t) => !rule_for(look.types, t)?.ink);
  const type_ink = (type?: string): Ink | undefined => !type ? undefined
    : rule_for(look.types, type)?.ink ?? (free.length ? { colour: free[loose.indexOf(key(type)) % free.length]! } : turn(types.indexOf(key(type))));
  const tag_rule = (c: Card, has: (r: Rule) => unknown) => look.tags.find((r) => has(r) && c.tags.some((t) => key(t) === key(r.name)));
  // By its own word, then the look's word for this card
  const paint = (c: Card): Ink | undefined => {
    const said = (c.color ? ink_of(c.color) : undefined) ?? rule_for(look.cards, c.name)?.ink;
    if (said) return said;
    if (outside.has(key(c.name)) || how === "none") return undefined;
    if (how === "tag") return tag_rule(c, (r) => r.ink)?.ink;
    if (how === "type") return type_ink(c.type);
    const up = parent.get(c.id);
    return up && !apart.includes(c) ? paint(own.find((o) => o.id === up)!) : turn(apart.indexOf(c));
  };
  const draw = (c: Card): IconName => (c.icon && icon_of(c.icon)) || rule_for(look.cards, c.name)?.icon || tag_rule(c, (r) => r.icon)?.icon || rule_for(look.types, c.type)?.icon || usual_icon(c.type) || "role_leaf";

  // In the order it names them, then as they were read
  const inside = (c: Card, order: string[]) => { const at = (o: Card) => { const i = order.findIndex((n) => by.get(key(n)) === o); return i < 0 ? order.length : i; };
    return own.filter((o) => parent.get(o.id) === c.id).sort((a, b) => at(a) - at(b)).map((o) => o.id); };
  const entries: Entry[] = all.map((c) => {
    const { relations: _r, color: _c, status: _s, icon: _i, part_of: _p, contains, ...rest } = c;
    const [ink, status, up] = [paint(c), status_of(c.status), parent.get(c.id)];
    const cut = lists.get(c);
    return { ...rest, facts: [...(facts.get(c) ?? c.facts), ...(c.status && !status ? [{ name: "status", value: c.status }] : [])],
      ...(cut && { inputs: cut.inputs.map((i) => i.what), outputs: cut.outputs.map((o) => o.what) }),
      icon: draw(c), ...(ink && { ink }), ...(status && { status }), ...(up && { parent: up }), kids: inside(c, contains), ...(outside.has(key(c.name)) && { outside: true as const }) };
  });
  const same = (a?: Ink, b?: Ink) => JSON.stringify(a) === JSON.stringify(b);
  const legend: Key[] = [];
  if (how === "type") for (const t of types) {
    const ink = type_ink(t);
    const word = own.find((c) => key(c.type ?? "") === t)!.type!;
    if (ink && entries.some((e) => key(e.type ?? "") === t && same(e.ink, ink))) legend.push({ name: rule_for(look.types, t)?.label ?? word, ink });
  }
  if (how === "tag") for (const r of look.tags) if (r.ink && entries.some((e) => same(e.ink, r.ink))) legend.push({ name: r.label ?? r.name, ink: r.ink });
  // One colour explains nothing
  if (legend.length < 2) legend.length = 0;
  const show = look.show ?? USUAL_FACE;
  if (show.includes("status")) for (const s of ["done", "active", "blocked", "planned"] as const) if (entries.some((e) => e.status === s)) legend.push({ name: s, status: s });

  const drawn = related(lines, rules);
  legend.push(...drawn.legend);
  for (const r of look.cards) if (!rule_for(all.map((c) => ({ name: c.name })), r.name)) {
    const near = nearest(r.name, names);
    notes.push({ level: "error", text: `the look names a card called ${r.name}, and there is none.${near ? ` Did you mean ${near}?` : ""}` });
  }

  // What is missing
  for (const c of own) {
    const joined = drawn.lines.some((l) => l.from === c.id || l.to === c.id) || parent.has(c.id) || own.some((o) => parent.get(o.id) === c.id);
    if (c.color && !ink_of(c.color)) error(c, `it has no color "${c.color}"; ${color_hint}`);
    if (c.icon && !icon_of(c.icon)) error(c, `it has no icon "${c.icon}"; ${icon_hint(c.icon)}`);
    if (!c.description) error(c, `it needs one sentence that says what it is. Add a line: "description: ..."`);
    else if (c.description.length > LONG) advise(c, `its description is ${c.description.length} letters long, and a card shows about ${LONG}. Keep one sentence, and move the rest below`);
    const person = usual_icon(c.type) === "role_actor";
    if (!c.purpose && !parent.has(c.id) && !person) advise(c, `say why it exists: "purpose: ..."`);
    if (!c.inputs.length && !c.outputs.length && !parent.has(c.id) && !person) advise(c, `say what goes in and what comes out: "inputs: ..." and "outputs: ..."`);
    if (!joined && own.length > 1 && !notes.some((n) => n.level === "error" && n.card === c.name)) advise(c, `nothing joins it to the other cards. Say how it relates to one, such as "${rules[0]!.name}: ${names.find((n) => n !== c.name)}"`);
    if (c.status && !status_of(c.status)) advise(c, `its status "${c.status}" has no mark; use done, active, blocked or planned`);
  }
  // Words of a line that none of the author's relations has
  if (look.relations?.length) for (const l of lines) if (l.kind === "said") for (const label of l.label.split(", ")) {
    const c = own.find((o) => o.id === l.from);
    if (c && label && !relation_of(rules, label, "said")) advise(c, `it says "${label}" of ${all.find((o) => o.id === l.to)!.name}, which is not one of your relations. ${no_relation(rules, label)}`);
  }
  // What a card says goes in or comes out, against what the cards inside it say
  for (const e of entries.filter((e) => e.kids.length)) for (const [side, word, how] of [["inputs", "goes in", "takes"], ["outputs", "comes out", "gives"]] as const) {
    const held = new Set(e.kids.flatMap((k) => entries.find((o) => o.id === k)![side]).map((x) => key(thing(x))));
    const [met, lone] = [e[side].filter((x) => held.has(key(thing(x)))), e[side].filter((x) => !held.has(key(thing(x))))];
    if (met.length && lone.length) advise(own.find((o) => o.id === e.id)!, `it says ${lone.map((x) => `"${x}"`).join(" and ")} ${word}, and no card inside it ${how} that`);
  }
  if (!own.length) notes.push({ level: "error", text: "there are no cards yet. A card is a Markdown file with a name and one sentence that says what it is" });
  if (tops.length > NEAR) notes.push({ level: "advice", text: `there are ${tops.length} cards side by side, more than a reader takes in at once. Put some inside others with "part of: ..."` });
  notes.sort((a, b) => Number(a.level === "advice") - Number(b.level === "advice"));
  return { version: 1, title, ...(description && { description }), cards: entries, lines: drawn.lines, ...(flow.length && { flow }), legend, tags: look.tags.flatMap((r) => r.ink ? [{ name: r.name, ink: r.ink }] : []),
    ...(look.relations?.length && { relations: look.relations }), show, notes };
}

/** Whether a line is of the relation called so. */
export const is_of = (l: Line, relation: string): boolean => l.type === relation || !!l.types?.includes(relation);

/** **Lines by their relations**: each told which it is and given its colour, and a legend row for each that is drawn. A
 *  line worked out rather than stated is kept only where a relation is found that way. */
export function related(lines: readonly Line[], rules: readonly Relation[]): { lines: Line[]; legend: Key[] } {
  const out = lines.flatMap(({ type: _t, types: _s, ink: _i, ...l }): Line[] => {
    const all = [...new Set((l.kind === "said" ? l.label.split(", ") : [l.label]).flatMap((label) => relation_of(rules, label, l.kind) ?? []))];
    const rule = all[0];
    if (!rule && l.kind !== "said") return [];
    return [{ ...l, ...(rule && { type: rule.name }), ...(all.length > 1 && { types: all.map((r) => r.name) }), ...(rule?.ink && { ink: rule.ink }) }];
  });
  return { lines: out, legend: rules.filter((r) => out.some((l) => is_of(l, r.name))).map((r) => ({ name: r.name, line: r.name, ...(r.text && { text: r.text }), ...(r.ink && { ink: r.ink }) })) };
}

/** The relations of two lines drawn as one. */
function both(a: Line, b: Line): { types?: string[] } {
  const all = [...new Set([a, b].flatMap((l) => l.types ?? l.type ?? []))];
  return all.length > 1 ? { types: all } : {};
}

/** **What one layer draws**: the cards inside `parent` (the top ones when none), and the lines between
 *  them, each line raised to the cards on this layer that hold its ends. With `near`, also the cards
 *  elsewhere that the layer's own cards are joined to. */
export function layer(system: System, parent?: string, { near = false } = {}): { cards: Entry[]; lines: Line[] } {
  const by = new Map(system.cards.map((c) => [c.id, c]));
  const here = new Set(system.cards.filter((c) => c.parent === parent).map((c) => c.id));
  const up = (id: string): string | undefined => { let at = by.get(id); while (at && !here.has(at.id)) at = at.parent ? by.get(at.parent) : undefined; return at?.id; };
  const far = new Set<string>();
  const reach = (id: string) => {
    const own = up(id);
    if (own || !near) return own;
    // The card elsewhere, as large as it can be without holding this layer
    let at = by.get(id);
    const holds = new Set<string>();
    for (let p = parent; p; p = by.get(p)?.parent) holds.add(p);
    if (!at || holds.has(at.id)) return undefined;
    while (at.parent && !holds.has(at.parent)) at = by.get(at.parent)!;
    far.add(at.id);
    return at.id;
  };
  const out = new Map<string, Line>();
  const links = new Map<string, number>();
  for (const l of system.lines) {
    if (!up(l.from) && !up(l.to)) continue;
    const [from, to] = [reach(l.from), reach(l.to)];
    if (!from || !to || from === to) continue;
    const had = out.get(`${from}>${to}`);
    const n = links.get(`${from}>${to}`) ?? 0;
    if (l.kind === "link") links.set(`${from}>${to}`, n + 1);
    if (had?.kind === "link" && l.kind === "link") had.label = `${n + 1} links`;
    // What two say of each other tells more than that their pages link
    else if (had?.kind === "link") out.set(`${from}>${to}`, { ...l, from, to });
    else if (had && l.kind === "link") continue;
    else if (!had) out.set(`${from}>${to}`, { ...l, from, to });
    else if (l.label && !had.label.split(", ").includes(l.label)) out.set(`${from}>${to}`, { ...had, kind: had.kind === "mention" ? l.kind : had.kind, label: [had.label, l.label].filter(Boolean).join(", "), ...both(had, l) });
  }
  return { cards: system.cards.filter((c) => here.has(c.id) || far.has(c.id)), lines: [...out.values()] };
}

/** The card a system opens inside of: the one that holds all the rest, where there is one. */
export function front(system: System): string | undefined {
  const top = system.cards.filter((c) => !c.parent && !c.outside);
  return top.length === 1 && top[0]!.kids.length ? top[0]!.id : undefined;
}

/** What goes into a layer from outside it, or comes out of it, as an end of its flow. */
export type End = { id: string; name: string; side: "in" | "out" };

/** **How work moves through a layer** (docs/system-cards.md, *Flow*): the cards inside `parent`, what each gives the
 *  next, and at either end what goes in and what comes out. Those ends are the ones `parent` states; where
 *  it states none that its cards know, they are all that no card there gives, and all that none takes. Null when nothing passes. */
export function flow_of(system: System, parent?: string): { cards: Entry[]; ends: End[]; lines: Line[] } | null {
  const { cards: all, lines } = layer({ ...system, lines: system.flow ?? [] }, parent);
  const holder = system.cards.find((c) => c.id === parent);
  const cards = all.filter((c) => !c.outside);
  if (holder) cards.sort((a, b) => holder.kids.indexOf(a.id) - holder.kids.indexOf(b.id));
  const same = (a: string, b: string) => key(thing(a)) === key(thing(b));
  const ends: End[] = [];
  const out: Line[] = [];
  for (const [side, own, other] of [["in", "inputs", "outputs"], ["out", "outputs", "inputs"]] as const) {
    const said = cards.flatMap((c) => c[own]);
    const stated = (holder?.[own] ?? []).filter((x) => said.some((y) => same(x, y)));
    const loose = said.filter((x) => !cards.some((c) => c[other].some((y) => same(x, y))));
    for (const x of stated.length ? stated : loose) {
      const id = `${side}.${slug(thing(x))}`;
      if (ends.some((e) => e.id === id)) continue;
      ends.push({ id, name: thing(x), side });
      for (const c of cards) if (c[own].some((y) => same(x, y))) out.push({ ...(side === "in" ? { from: id, to: c.id } : { from: c.id, to: id }), label: "", kind: "data" });
    }
  }
  // What nothing passes to or from has no place in it
  const drawn = [...lines.filter((l) => [l.from, l.to].every((id) => cards.some((c) => c.id === id))), ...out];
  return !lines.length && !(ends.some((e) => e.side === "in") && ends.some((e) => e.side === "out")) ? null
    : { cards: cards.filter((c) => drawn.some((l) => l.from === c.id || l.to === c.id)), ends, lines: drawn };
}

/** **One card and all it works with**, wherever that is in the system: what it takes and from whom, what it gives and to whom,
 *  and how it relates. The lines of the cards inside it are its own. Another card is drawn as large as it can be without
 *  holding this one. What nobody gives it, or takes from it, is an end. */
export function around(system: System, id: string): { cards: Entry[]; ends: End[]; lines: Line[] } {
  const by = new Map(system.cards.map((c) => [c.id, c]));
  const holds = new Set<string>();
  for (let at = by.get(id); at; at = at.parent ? by.get(at.parent) : undefined) holds.add(at.id);
  const other = (from: string): string | undefined => {
    let at = by.get(from);
    while (at?.parent && !holds.has(at.parent)) at = by.get(at.parent);
    return at && !holds.has(at.id) ? at.id : undefined;
  };
  const inside = (from: string) => { for (let at = by.get(from); at; at = at.parent ? by.get(at.parent) : undefined) if (at.id === id) return true; return false; };
  const out = new Map<string, Line>();
  const found = new Set([id]);
  // What passes between two says more than how they relate, and is drawn first; a link between their pages, last
  for (const l of [...system.flow ?? [], ...system.lines.filter((l) => l.kind !== "link"), ...system.lines.filter((l) => l.kind === "link")]) {
    const [a, b] = [inside(l.from), inside(l.to)];
    if (a === b) continue;
    const far = other(a ? l.to : l.from);
    if (!far) continue;
    const [from, to] = a ? [id, far] : [far, id];
    const had = out.get(`${from}>${to}`);
    found.add(far);
    if (!had) out.set(`${from}>${to}`, { ...l, from, to });
    else if (l.label && l.kind !== "link" && !had.label.split(", ").includes(l.label)) out.set(`${from}>${to}`, { ...had, label: [had.label, l.label].filter(Boolean).join(", "), ...both(had, l) });
  }
  const own = by.get(id);
  const same = (a: string, b: string) => key(thing(a)) === key(thing(b));
  const ends: End[] = [];
  const lines = [...out.values()];
  for (const [side, said] of [["in", own?.inputs ?? []], ["out", own?.outputs ?? []]] as const) for (const x of said) {
    if ((system.flow ?? []).some((l) => (side === "in" ? inside(l.to) && !inside(l.from) : inside(l.from) && !inside(l.to)) && same(l.label, x))) continue;
    const end = `${side}.${slug(thing(x))}`;
    if (ends.some((e) => e.id === end)) continue;
    ends.push({ id: end, name: thing(x), side });
    lines.push({ ...(side === "in" ? { from: end, to: id } : { from: id, to: end }), label: "", kind: "data" });
  }
  return { cards: system.cards.filter((c) => found.has(c.id)), ends, lines };
}

/** A line's name, short enough for a drawing: its first two, and how many more. */
export function short(label: string): string {
  const all = label.split(", ").filter(Boolean);
  return all.length > 2 ? `${all.slice(0, 2).join(", ")} +${all.length - 2}` : all.join(", ");
}

/** The card a person means by `name`: its id, or its name however it is spaced or cased. */
export function find_card(system: System, name: string): Entry | undefined {
  return system.cards.find((c) => c.id === name) ?? system.cards.find((c) => key(c.name) === key(name));
}

/** What to say of a name no card has. */
export function no_card(system: System, name: string): string {
  const names = system.cards.filter((c) => !c.outside).map((c) => c.name);
  const near = nearest(name, names);
  return `there is no card called "${name}". ${near ? `Did you mean ${near}?` : `There are ${names.join(", ")}`}`;
}
