/** A card as markdown: frontmatter for what it is and what it answers, then its body.
 *
 *  **The graph is the truth.** `card_text` writes a block or a definition as its card source;
 *  `read_card` splits one back into frontmatter and body, for the `markdown` and `attach` actions to
 *  turn into ordinary changes. The frontmatter is a diagram file's: one schema, YAML. */

import { parse, stringify } from "yaml";
import { def_at } from "./defs";
import { tag_at } from "./library";
import type { Block, Graph, Id } from "./types";

/** The keys a block says itself with, in a diagram file and a card source alike. **Its answers
 *  are under `values`** — on a definition, its attributes' defaults — so an answer may be named
 *  like any key. */
export const BLOCK_KEYS = [
  "name", "type", "def", "description", "tags", "groups", "constraints", "traits", "settings",
  "body",
  "source", "of", "datum", "direction", "colormap", "parent", "cell",
  "grid", "values", "w", "h", "ports", "rows", "cols", "blocks", "relations",
  "note", "records", "open", "about", "presentations", "fragments",
] as const;

/** Whether a key is one a block says itself with. */
export function is_block_key(key: string): boolean {
  return (BLOCK_KEYS as readonly string[]).includes(key);
}

/** The answers a map says under `values`: a map of name to value, or a list of
 *  `{ name, value }`. */
export function values_in(map: Record<string, unknown>): [string, unknown][] {
  const said = map["values"];
  if (Array.isArray(said)) {
    return (said as { name?: unknown; value?: unknown }[])
      .filter((v) => v?.name !== undefined).map((v) => [said_as(v.name), v.value]);
  }
  return said && typeof said === "object" ? Object.entries(said) : [];
}

/** Frontmatter: a fence of dashes, YAML, a fence of dashes. */
const FRONT = /^---\r?\n([\s\S]*?)\r?\n?---[ \t]*(?:\r?\n|$)/;

/** A card source read: what its frontmatter says, and the body after it. */
export type Card = { front: Record<string, unknown>; body: string };


/** A block or a definition as its card source. */
export function card_text(graph: Graph, id: Id): string {
  const b = graph.blocks[id];
  if (!b) return "";
  const front = b.def ? defined(graph, b) : used(graph, b);
  const body = b.body ?? "";
  /** A body that opens with a fence of dashes is fenced off, so it is never read as frontmatter. */
  const said = Object.keys(front).length
    ? `---\n${stringify(front, { lineWidth: 0 }).trimEnd()}\n---\n`
    : /^---\r?\n/.test(body) ? "---\n---\n" : "";
  return said + body;
}

/** A card source split into its frontmatter and its body. Frontmatter that is not a YAML map is a
 *  fault, thrown with what the reader said. */
export function read_card(text: string): Card {
  const match = FRONT.exec(text);
  if (!match) return { front: {}, body: text };
  const front: unknown = parse(match[1] ?? "") ?? {};
  if (typeof front !== "object" || Array.isArray(front)) {
    throw new Error("the frontmatter has to be a map of keys");
  }
  return { front: front as Record<string, unknown>, body: text.slice(match[0].length) };
}

/** A frontmatter answer as the text a value holds: a list joined by commas, a map as YAML. */
export function said_as(value: unknown): string {
  if (value === null || value === undefined) return "";
  if (Array.isArray(value)) return value.map(said_as).join(", ");
  if (typeof value === "object") return stringify(value, { lineWidth: 0 }).trim();
  return String(value);
}

/** Names from a frontmatter list, or one said with commas. */
export function names_in(value: unknown): string[] {
  const all = Array.isArray(value) ? value.map(said_as) : said_as(value).split(",");
  return all.map((n) => n.trim()).filter(Boolean);
}


/** A usage's frontmatter: its name, what it is, its tags and groups, its source, then its
 *  answers. */
function used(graph: Graph, b: Block): Record<string, unknown> {
  const front: Record<string, unknown> = {};
  if (b.name) front["name"] = b.name;
  const type = def_at(graph, b.type);
  if (type) front["type"] = type.name;
  if (b.description) front["description"] = b.description;
  if (b.tags) front["tags"] = named(graph, b.tags);
  /** Membership beside finding-tags, so a domain tag is never read again as a group. A file
   *  names a group, so an unnamed one is not said. */
  const groups = (b.groups ?? []).flatMap((g) => graph.blocks[g]?.name?.trim() || []);
  if (groups.length) front["groups"] = groups;
  if (b.source) front["source"] = b.source;
  if (b.values?.length) {
    front["values"] = Object.fromEntries(b.values.map((v) => [v.name, scalar(v.value)]));
  }
  return front;
}

/** A definition's frontmatter: its name, what it extends, that it is one, what it carries, then
 *  its attributes' defaults. */
function defined(graph: Graph, b: Block): Record<string, unknown> {
  const front: Record<string, unknown> = { name: b.name ?? "" };
  const up = def_at(graph, b.type);
  if (up) front["type"] = up.name;
  front["def"] = {};
  if (b.description) front["description"] = b.description;
  if (b.tags) front["tags"] = named(graph, b.tags);
  if (b.traits) front["traits"] = [...b.traits];
  const defaults = (b.def?.attributes ?? []).filter((a) => a.default !== undefined);
  if (defaults.length) {
    front["values"] = Object.fromEntries(defaults.map((a) => [a.name, scalar(a.default!)]));
  }
  return front;
}

/** A list of tags by name. */
function named(graph: Graph, ids: Id[]): string[] {
  return ids.map((id) => tag_at(graph, id)?.name ?? id);
}

/** A value as YAML says it: a number or a yes and a no unquoted where it reads back the same,
 *  anything else as written. */
function scalar(value: string): unknown {
  if (/^-?\d/.test(value) && String(Number(value)) === value) return Number(value);
  if (value === "true" || value === "false") return value === "true";
  return value;
}
