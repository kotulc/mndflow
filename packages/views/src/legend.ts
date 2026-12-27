/** What the open layer draws, as the key to reading it. */

import { MARK_MEANING, type Mark, type Role } from "@mnd/core";
import { tint_attrs, type Look, type Tint } from "./look";
import type { Scene } from "./scene";

/** One row: a swatch and what it means. A kind row paints itself from the look it folds, so the
 *  swatch is the card's own paint rather than a second answer about it. */
export type Row = {
  key: string;
  word: string;
  /** How many of it the layer draws. */
  count: number;
  /** Kinds only: the paint, straight off a card that wears it. */
  look?: Look;
  /** Kinds only: what the icon falls back to where the look set none. */
  role?: Role;
  /** Marks only: what standing in for that thing means. */
  about?: string;
  /** Tags and colours: the colour its dot wears. */
  tint?: Tint;
  /** Colours and statuses: its rule's place in the colormap, which orders the rows. */
  at?: number;
  /** Statuses only: the status, whose icon it wears (`@mnd/glyphs` `STATUS_ICON`). */
  status?: string;
};

/** The key to one layer: **what each colour and status means** where a colormap gives them (in
 *  the colormap's order: neither stands without its name), what its cards are, what each tag's
 *  colour means, and what they stand in for. */
export type Legend = { colours: Row[]; statuses: Row[]; kinds: Row[]; tags: Row[]; marks: Row[] };

/** A look without the colour its colormap gave it: a kind row says what a card is, not what it
 *  is about. */
function unmapped(look: Look): Look {
  const { hue: _h, colour: _c, legend: _l, ...rest } = look;
  if (!look.legend) return look;
  return look.legend.kind ? { ...rest, ...(look.hue !== undefined ? { hue: look.hue } : {}) } : rest;
}

/** Cards drawn the same way fold together, so one kind restyled by hand counts its variants
 *  separately until `one_per_word` decides which of them the kind looks like. */
function kind_key(look: Look | undefined, word: string, role: Role | undefined): string {
  const paint = !look ? "" : look.hue === undefined ? look.family
                                                    : String(look.hue);
  return `${word}|${paint}|${look?.icon ?? ""}|${role ?? ""}`;
}

/** One row per word, painted as most of its cards are. **A card somebody restyled is an
 *  exception, not a second kind** — listing it again would say the layer holds two sorts of
 *  block when it holds one, drawn twice. */
function one_per_word(rows: Iterable<Row>): Row[] {
  const out = new Map<string, Row>();
  for (const row of rows) {
    const had = out.get(row.word);
    if (!had) out.set(row.word, { ...row, key: row.word });
    else if (row.count > had.count) out.set(row.word, { ...row, key: row.word,
                                                        count: had.count + row.count });
    else had.count += row.count;
  }
  return [...out.values()];
}

/** What the open layer draws, folded and counted. Read off the scene alone: everything a card
 *  wears is already on it, so nothing here asks the graph a second time. */
export function legend_of(scene: Scene): Legend {
  const colours = new Map<string, Row>();
  const statuses = new Map<string, Row>();
  const kinds = new Map<string, Row>();
  const tags = new Map<string, Row>();
  const marks = new Map<string, Row>();

  for (const n of scene.nodes) {
    /** A cell is its grid's lattice, not a card of its own. */
    if (n.data.marks.includes("cell")) continue;

    const row = n.data.look?.legend;
    if (row) {
      const had = colours.get(row.name);
      if (had) had.count++;
      else colours.set(row.name, { key: `colour|${row.name}`, word: row.name, count: 1, at: row.at,
                                   tint: tint_attrs(n.data.look) });
    }

    const stood = n.data.look?.status;
    if (stood) {
      const had = statuses.get(stood.name);
      if (had) had.count++;
      else statuses.set(stood.name, { key: `status|${stood.name}`, word: stood.name, count: 1,
                                      at: stood.at, status: stood.is });
    }

    const look = n.data.look ? unmapped(n.data.look) : undefined;
    const word = look?.kind ?? n.data.role ?? "block";
    const key = kind_key(look, word, n.data.role);
    const kind = kinds.get(key);
    if (kind) kind.count++;
    else kinds.set(key, { key, word, count: 1, ...(look ? { look } : {}),
                          ...(n.data.role ? { role: n.data.role } : {}) });

    /** The tags its facts strip wears, as solid dots. */
    for (const t of n.data.facts?.tags ?? []) {
      const tag = tags.get(t.id);
      if (tag) tag.count++;
      else tags.set(t.id, { key: t.id, word: t.label, count: 1, tint: t.tint });
    }

    for (const stamp of n.data.stamps ?? []) {
      const mark = marks.get(stamp);
      if (mark) mark.count++;
      else marks.set(stamp, { key: stamp, word: stamp, count: 1,
                              about: MARK_MEANING[stamp as Mark] });
    }
  }

  const by_word = (a: Row, z: Row) => a.word.localeCompare(z.word);
  const ranked = (a: Row, z: Row) => a.at! - z.at! || by_word(a, z);
  return { colours: [...colours.values()].sort(ranked),
           statuses: [...statuses.values()].sort(ranked),
           kinds: one_per_word(kinds.values()).sort(by_word),
           tags: [...tags.values()].sort(by_word), marks: [...marks.values()].sort(by_word) };
}
