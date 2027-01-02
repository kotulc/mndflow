/** **Reading system cards** (docs/system-cards.md). A card is Markdown about one thing: a name, `key: value`
 *  lines, and any prose. The lines may sit under a heading or in the frontmatter, and one file may
 *  hold one card or many. Nothing but a name is needed, and nothing written is lost: a key this does
 *  not know is kept as a fact of the card. */

import { parse } from "yaml";
import { items, line, plain, sentence, slug } from "./text.ts";

/** What a card says of another: `to` is the other's name as written, `label` how they relate. */
export type Said = { to: string; label: string; back?: true };

/** `size` and `holds` are of a page's: its length in words, and how many of each kind of block it has. */
export type Section = { title: string; body: string; size?: number; holds?: Record<string, number> };

export type Card = {
  id: string; name: string;
  type?: string; description?: string; purpose?: string;
  inputs: string[]; outputs: string[]; maintains: string[]; tags: string[];
  /** The cards inside it, where it is the one to say so. */
  contains: string[];
  status?: string; icon?: string; color?: string; url?: string; repo?: string;
  /** Where a presentation of it plays. */
  deck?: string;
  /** The card it is inside. */
  part_of?: string;
  relations: Said[];
  /** Any other `key: value`, as written, in order. */
  facts: { name: string; value: string }[];
  /** Its prose, and its sections, as Markdown. */
  body: string;
  sections: Section[];
  /** Where it was read from. */
  file: string; line: number;
};

/** What each key may also be called. */
const ALIASES: Record<string, string> = {
  title: "name", kind: "type", summary: "description", about: "description", why: "purpose", goal: "purpose",
  input: "inputs", takes: "inputs", consumes: "inputs", output: "outputs", gives: "outputs", produces: "outputs",
  owns: "maintains", keeps: "maintains", tag: "tags", labels: "tags", state: "status",
  colour: "color", accent: "color", link: "url", site: "url", website: "url", repository: "repo", source: "repo",
  presentation: "deck", slides: "deck", "presented at": "deck",
  parent: "part of", in: "part of", inside: "part of", part_of: "part of",
  holds: "contains", "made of": "contains", "consists of": "contains",
  relation: "relations", relates: "relations", "relates to": "relations", related: "relations", "related to": "relations",
  links: "relations", connections: "relations",
};
const WORDS = ["name", "type", "description", "purpose", "status", "icon", "color", "url", "repo", "deck", "part of"] as const;
const LISTS = ["inputs", "outputs", "maintains", "tags", "contains"] as const;
/** The keys that make a heading a card. */
const KNOWN = new Set<string>([...WORDS, ...LISTS, "relations"]);

/** Keys that say how a card relates to those it names, whether or not a card is written for them. */
export const VERBS = ["uses", "used by", "needs", "depends on", "calls", "reads", "writes", "reads from", "writes to", "sends to",
  "gets from", "feeds", "serves", "runs on", "hosted on", "built with", "publishes to", "asks", "tells", "supports"];

type Raw = { key: string; value: unknown }[];

const spell = (key: string) => { const k = line(key.toLowerCase().replace(/_/g, " ")); return ALIASES[k] ?? ALIASES[key.toLowerCase()] ?? k; };

const FRONT = /^\uFEFF?---\r?\n([\s\S]*?)\r?\n---[ \t]*(?:\r?\n|$)/;
const HEADING = /^(#{1,6})\s+(.+?)\s*#*\s*$/;
const FENCE = /^ {0,3}(`{3,}|~{3,})/;
// `key: value`, bold or not, as a bullet or not; at most three words, so prose with a colon stays prose
const PAIR = /^(?:[-*+]\s+)?(?:\*\*|__)?([A-Za-z][\w-]*(?: [\w-]+){0,2})(?:\*\*|__)?\s*:(?:\*\*|__)?(?:\s+(.*))?$/;
const BULLET = /^\s*[-*+]\s+(.*)$/;

type Part = { title: string; depth: number; at: number; lines: string[] };

/** A page cut at its headings; what comes before the first has depth 0. */
function parts_of(text: string, from: number): Part[] {
  const out: Part[] = [{ title: "", depth: 0, at: from, lines: [] }];
  let fence = "";
  text.split(/\r?\n/).forEach((l, i) => {
    const mark = FENCE.exec(l)?.[1];
    if (fence) { if (mark && mark[0] === fence[0] && mark.length >= fence.length && !l.trim().slice(mark.length)) fence = ""; }
    else if (mark) fence = mark;
    const head = !fence && !mark ? HEADING.exec(l) : null;
    if (head) out.push({ title: plain(head[2]!.replace(/\s*\[#[\w-]+\]$/, "")), depth: head[1]!.length, at: from + i, lines: [] });
    else out.at(-1)!.lines.push(l);
  });
  return out;
}

/** The `key: value` lines a part opens with, and the prose after them. */
function pairs_of(lines: readonly string[]): { raw: Raw; body: string } {
  const raw: Raw = [];
  let i = 0;
  while (i < lines.length) {
    const l = lines[i]!.trim();
    if (!l || /^<!--.*-->$/.test(l)) { i++; continue; }
    const pair = PAIR.exec(l);
    if (!pair) break;
    const key = spell(pair[1]!);
    let value = pair[2]?.trim() ?? "";
    i++;
    if (!value) {
      // A list under its key
      const list: string[] = [];
      let at = i;
      while (at < lines.length && (BULLET.test(lines[at]!) || !lines[at]!.trim())) {
        const b = BULLET.exec(lines[at]!);
        // The next pair written as a bullet is not this one's
        if (b && /^\S/.test(lines[at]!) && PAIR.test(b[1]!) && KNOWN.has(spell(PAIR.exec(b[1]!)![1]!))) break;
        if (b) { list.push(b[1]!.trim()); i = at + 1; }
        at++;
      }
      raw.push({ key, value: list });
      continue;
    }
    // A long value may run on to the next lines
    while (i < lines.length && lines[i]!.trim() && !PAIR.test(lines[i]!.trim()) && !BULLET.test(lines[i]!) && !FENCE.test(lines[i]!)) value += ` ${lines[i++]!.trim()}`;
    raw.push({ key, value });
  }
  return { raw, body: lines.slice(i).join("\n").replace(/<!--[\s\S]*?-->/g, "").trim() };
}

const words = (value: unknown): string => typeof value === "string" ? value.trim() : value === null || value === undefined ? ""
  : Array.isArray(value) ? value.map(words).join(", ") : typeof value === "object" ? Object.entries(value).map(([k, v]) => `${k}: ${words(v)}`).join(", ") : String(value);
const listed = (value: unknown): string[] => (Array.isArray(value) ? value.map((v) => plain(words(v)).replace(/\.$/, "")) : items(plain(words(value)))).filter(Boolean);

/** A relation as written: `plays MndMap`, `MndMap: plays it`, `{ to: MndMap, label: plays }`. Which words are
 *  the other's name is settled when the cards are joined. */
function said_of(value: unknown): Said[] {
  if (Array.isArray(value)) return value.flatMap((v) => typeof v === "string" ? one(v) : said_of(v));
  if (value && typeof value === "object") {
    const v = value as Record<string, unknown>;
    if (typeof v["to"] === "string") return [{ to: v["to"], label: words(v["label"] ?? v["as"] ?? "") }];
    return Object.entries(v).map(([to, label]) => ({ to, label: words(label) }));
  }
  return items(words(value)).flatMap(one);
}
const LINK = /\[([^\]]+)\]\(\s*<?([^)\s>]+)>?(?:\s+["']([^"']*)["'])?\s*\)/g;
function one(text: string): Said[] {
  const link = [...text.matchAll(LINK)][0];
  if (link) return [{ to: plain(link[1]!), label: link[3] ?? plain(text.replace(link[0], "")).replace(/[:\s-]+$/, "") }];
  const named = /^([^:]+):\s+(.+)$/.exec(text);
  return [named ? { to: plain(named[1]!), label: plain(named[2]!) } : { to: plain(text), label: "" }];
}

/** The links in a card's prose to other cards' files: relations, named by the link's title. */
function linked(text: string): Said[] {
  return [...text.replace(/^(`{3,}|~{3,})[\s\S]*?^\1/gm, "").matchAll(/(?<!!)\[([^\]]+)\]\(\s*<?([^)\s>]+)>?(?:\s+["']([^"']*)["'])?\s*\)/g)]
    .filter((m) => /^[^:#]+\.mdx?(#.*)?$/.test(m[2]!))
    .map((m) => ({ to: m[2]!.split("#")[0]!.split("/").at(-1)!.replace(/\.mdx?$/, ""), label: m[3] ?? "" }));
}

/** A card from its parts. */
function made(name: string, raw: Raw, body: string, sections: Section[], file: string, at: number): Card {
  const card: Card = { id: "", name, inputs: [], outputs: [], maintains: [], tags: [], contains: [], relations: [], facts: [], body, sections, file, line: at };
  for (const { key, value } of raw) {
    if (key === "name") card.name = plain(words(value)) || card.name;
    else if (key === "id") card.id = slug(words(value));
    else if (key === "relations") card.relations.push(...said_of(value));
    else if (key === "part of") card.part_of = one(words(value))[0]?.to;
    else if ((LISTS as readonly string[]).includes(key)) card[key as typeof LISTS[number]].push(...listed(value));
    else if ((WORDS as readonly string[]).includes(key)) {
      const said = plain(words(value));
      if (said) card[key as "type"] = said;
    }
    else if (VERBS.includes(key)) card.relations.push(...said_of(value).map((s) => key === "used by"
      ? { ...s, label: s.label || "uses", back: true as const } : { ...s, label: s.label || key }));
    else if (words(value)) card.facts.push({ name: key, value: plain(words(value)) });
  }
  card.id ||= slug(card.name);
  // Said in prose alone, its first sentence is what it is
  if (!card.description && body) {
    const first = body.split(/\n\s*\n/).find((p) => !/^\s*([-*+>|#]|\d+\.|`{3}|~{3}|!\[|<)/.test(p));
    if (first) card.description = sentence(first);
  }
  card.relations.push(...linked([body, ...sections.map((s) => s.body)].join("\n\n")));
  return card;
}

/** A page's headings, each with its `key: value` lines and the words after them. */
export function headed(text: string): { title: string; depth: number; raw: Raw; body: string }[] {
  const front = FRONT.exec(text);
  return parts_of(front ? text.slice(front[0].length) : text, 1).filter((p) => p.depth > 0).map((p) => ({ title: p.title, depth: p.depth, ...pairs_of(p.lines) }));
}

/** Sections that only fill in a key: `## Inputs` over a list. */
function filled(p: Part): Raw | null {
  const key = spell(p.title);
  if (!KNOWN.has(key) && !VERBS.includes(key) || key === "name") return null;
  const text = p.lines.join("\n").trim();
  const bullets = text.split("\n").filter((l) => l.trim());
  return [{ key, value: bullets.length && bullets.every((l) => BULLET.test(l)) ? bullets.map((l) => BULLET.exec(l)![1]!) : line(text) }];
}

/** **The cards in one file.** `whole`: the file is about a card (it sits among the cards), so it is one
 *  even with no `key: value` line; otherwise only headings over such lines are, and the rest of the
 *  page is passed over. */
export function read_cards(text: string, file = "card.md", { whole = true }: { whole?: boolean } = {}): Card[] {
  const front = FRONT.exec(text);
  let meta: Raw = [];
  if (front) {
    let got: unknown;
    try { got = parse(front[1]!); } catch (e) { throw new Error(`${file}: the lines between the dashes do not read: ${(e as Error).message.split("\n")[0]}`); }
    if (got && typeof got === "object" && !Array.isArray(got)) meta = Object.entries(got).map(([k, value]) => ({ key: spell(k), value }));
  }
  const rest = front ? text.slice(front[0].length) : text;
  const parts = parts_of(rest, front ? front[0].split("\n").length : 1);
  const read = parts.map((p) => ({ ...p, ...pairs_of(p.lines) }));
  const carded = (p: typeof read[number]) => p.depth > 0 && p.raw.some((r) => KNOWN.has(r.key) && r.key !== "name");

  const top = read.findIndex((p) => p.depth === 1);
  const opening = read[0]!;
  const held = read.filter((p, i) => i !== top && carded(p));
  const named = meta.some((r) => KNOWN.has(r.key)) || opening.raw.some((r) => KNOWN.has(r.key));
  // A page holding several cards, and saying nothing of itself, is a list of them
  const list = !named && held.length > 0 && (top < 0 || !carded(read[top]!)) && (held.length > 1 || !whole);
  const self = whole ? !list : named && meta.some((r) => r.key === "type" || r.key === "purpose" || r.key === "inputs" || r.key === "outputs");

  const out: Card[] = [];
  /** The cards open above a heading, outermost first. */
  const above: { depth: number; card: Card }[] = [];
  const holder = (depth: number) => { while (above.length && above.at(-1)!.depth >= depth) above.pop(); return above.at(-1)?.card; };
  if (self) {
    const base = file.split("/").at(-1)!.replace(/\.mdx?$/, "");
    const head = top < 0 ? undefined : read[top]!;
    const usual = base.replace(/[-_]+/g, " ").replace(/^./, (c) => c.toUpperCase());
    const card = made(head?.title || usual, [...meta, ...opening.raw, ...(head?.raw ?? [])], [opening.body, head?.body ?? ""].filter(Boolean).join("\n\n"), [], file, head?.at ?? 1);
    if (!meta.some((r) => r.key === "id") && whole && /^(card|system)$/i.test(base) === false && !head && !meta.some((r) => r.key === "name")) card.id = slug(base);
    out.push(card);
    above.push({ depth: head ? 1 : 0.5, card });
  }
  read.forEach((p, i) => {
    if (i === 0 || self && i === top) return;
    const inside = holder(p.depth);
    const fill = inside && filled(p);
    if (fill) {
      const more = made(inside.name, fill, "", [], file, p.at);
      for (const k of LISTS) inside[k].push(...more[k]);
      inside.relations.push(...more.relations);
      for (const k of ["type", "description", "purpose", "status", "icon", "color", "url", "repo", "part_of"] as const) if (more[k]) inside[k] = more[k];
      return;
    }
    if (carded(p)) {
      const card = made(p.title, p.raw, p.body, [], file, p.at);
      if (inside && !card.part_of) card.part_of = inside.name;
      out.push(card);
      above.push({ depth: p.depth, card });
    } else if (inside) {
      const text = p.lines.join("\n").trim();
      inside.sections.push({ title: p.title, body: text });
      inside.relations.push(...linked(text));
    }
  });
  return out;
}
