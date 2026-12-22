/** How a usage of a definition draws. */

import { alias_of, ALIGNS, ARROWS, BORDERS, config_of, CONTRASTS, DEFAULTS, def_at, icon_named,
         domain_of, FACE_PARTS, FAMILIES, FONTS, HEIGHTS, is_notation, is_box,
         is_container, is_grid, isa, is_interface, is_tie, kind_word, label_of, LARGE_FACES,
         notation_of,
         PARTS,
         attributes_of, behaviours_of, resolved, setting_of, SHAPES, SHOWN, WEIGHTS, WIDTHS,
         type Definition, type Graph,
         type Id, type Settings } from "@mnd/core";

import { mapped } from "./colour";

export type Family = (typeof FAMILIES)[number];
export type Width = (typeof WIDTHS)[number];
export type Border = (typeof BORDERS)[number];
export type Weight = (typeof WEIGHTS)[number];
export type Font = (typeof FONTS)[number];
export type Height = (typeof HEIGHTS)[number];
export type Align = (typeof ALIGNS)[number];
export type Contrast = (typeof CONTRASTS)[number];
export type Arrow = (typeof ARROWS)[number];
export type Part = (typeof PARTS)[number];
export type CardShape = (typeof SHAPES)[number];

/** What one usage looks like, as names from closed sets. */
export type Look = {
  /** Which family the theme paints this with. */
  family: Family;
  border_width: Width;
  border_style: Border;
  /** How far the border stands out from the card. */
  border_contrast?: Contrast;
  name_font: Font;
  name_weight: Weight;
  /** How far the name stands out. Absent is the ordinary one. */
  name_contrast?: Contrast;
  /** Which end of the card its name reads from. */
  align: Align;
  /** Whether this card is the size its face says, or keeps whatever size it was given. */
  height: Height;
  /** Whether the handle is drawn, where somebody said. */
  alias?: boolean;
  /** What the large face shows under the name, in order. */
  shows: readonly Part[];
  /** Which face it draws with, where its definition names one: `text` is its name alone. */
  face?: (typeof LARGE_FACES)[number];
  /** What it is drawn as, where it is not the plain box: its own word, else its layer's. */
  shape?: CardShape;
  /** The large face's size in units, where its definition said one. */
  size?: { w: number; h: number };
  /** False where the large face does not draw the name, so what it shows is the whole card. */
  head?: boolean;
  /** What sort of thing this is, as a word: the subtype where somebody named one, the base kind
   *  otherwise. */
  kind: string;
  /** The mark this draws in its corner instead of the one its role would. */
  icon?: string;
  /** The hue angle this paints itself with, where somebody gave one instead of naming a family. */
  hue?: number;
  /** The identity (1..8) its colormap gave it, which `hue` paints; a deck writes this, so the
   *  player follows its theme. */
  colour?: number;
  /** Its colormap row, for the legend: its name and its rule's place in the colormap; `kind`
   *  where no rule matched and its kind's colour shows, keyed by the kind's word after the rules;
   *  absent where nothing coloured it. */
  legend?: { name: string; at: number; kind?: true };
  /** Where it stands, by its colormap (`@mnd/glyphs` `STATUS_ICON`): the status, its legend
   *  row's name, and its rule's place. Drawn in ink in the head row, beside its kind. */
  status?: { is: string; name: string; at: number };
};

/** What a card is when its definition says nothing. */
export const PLAIN: Look = {
  family: DEFAULTS["style.family"],
  border_width: DEFAULTS["style.border_width"],
  border_style: DEFAULTS["style.border_style"],
  name_font: DEFAULTS["style.name_font"],
  name_weight: DEFAULTS["style.name_weight"],
  align: DEFAULTS["card.align"],
  height: DEFAULTS["card.height"],
  shows: [],
  kind: "block",
};

/** One value if it is in the set, or the fallback. */
function one<T extends string>(value: unknown, set: readonly T[], fallback: T): T {
  return typeof value === "string" && (set as readonly string[]).includes(value)
    ? value as T : fallback;
}

/** How this usage draws: its own look, coloured by its layer's colormap (`colour.ts`). */
export function look_of(graph: Graph, id: Id): Look {
  return mapped(graph, id, own_look(graph, id));
}

/** How this usage draws by its own settings alone. */
function own_look(graph: Graph, id: Id): Look {
  const block = graph.blocks[id];
  if (!block) return PLAIN;

  /** The chain, then the element's own last word. A reference to a block previews it, and a
   *  stand-in for a definition looks as its usages do: as what it stands for, but for what it
   *  says of itself, and its mark says it stands in. */
  const ref = resolved(graph, id);
  if (ref.stands_in) return stand_in(graph, id, ref.stands_in);
  /** A definition drawn on its package's layer reads as its usages do. */
  if (block.def) return stand_in(graph, id, block as Definition);
  const source = graph.blocks[ref.card]!;
  const card = faced(graph, source.id, setting_of(graph, source.id, "card"));
  const style = source === block ? setting_of(graph, id, "style")
    : { ...setting_of(graph, source.id, "style"), ...(block.settings?.["style"] ?? {}) };
  const named = def_at(graph, source.type)?.name;
  return dressed(graph, id, card, style, named ?? kind_word(graph, source).toLowerCase(),
                 source.type ?? source.id);
}

/** How a library entry paints its tiles and chips: the family or hue its chain says — its own,
 *  what it extends, its kind's base — read by the one resolver. */
export function entry_look(graph: Graph, id: Id): Look {
  const style = setting_of(graph, id, "style");
  const hue = typeof style["hue"] === "number" ? style["hue"] : undefined;
  return { ...PLAIN, ...(typeof style["family"] === "string" ? { family: style["family"] as Family } : {}),
           ...(hue !== undefined ? { hue } : {}) };
}

/** How a stand-in for a definition draws: as its usages, named, showing only what it has — a
 *  body handed to it, as a chart hands a tag what it means, and attributes where it has some —
 *  and a relation wearing its line. */
function stand_in(graph: Graph, id: Id, def: Definition): Look {
  const own = (graph.blocks[id]!.def ? {} : graph.blocks[id]!.settings) ?? {};
  /** Notation's definition is a card like any other: its face is its usages'. */
  const plain = notation_of(graph, def.id) ? { face: undefined } : {};
  const card = faced(graph, def.id,
                     { ...config_of(graph, def.id, "card"), ...plain, ...(own["card"] ?? {}) });
  const has = (part: unknown) => part === "body"
    ? !!graph.blocks[id]!.body
    : part === "attributes" && attributes_of(graph, def.id).length > 0;
  const shows = parts_of(card).filter((part) => part === "behaviours" || has(part));
  const style = { ...config_of(graph, def.id, "style"), ...(own["style"] ?? {}) };
  const relation = domain_of(graph, def.id) === "relation";
  const tie = relation && is_tie(graph, def.id);
  /** A definition says what it extends; a stand-in, as its usages, the definition it stands for. */
  const kind = graph.blocks[id]!.def ? def_at(graph, def.type)?.name ?? "" : def.name;
  const look = dressed(graph, id, { ...card, name: "show" }, style, kind, def.id, shows);
  return relation && !look.icon ? { ...look, icon: tie ? "relation_tie" : "relation_plain" } : look;
}

/** **A part with behaviours draws as a class card** where nobody named its face. */
function faced(graph: Graph, id: Id, card: Settings): Settings {
  return card["face"] === undefined && behaviours_of(graph, id).length
    ? { ...card, face: "class" } : card;
}

/** What a card's large face shows, in order: what its `card.face` maps onto, nothing unsaid. */
function parts_of(card: Settings): readonly Part[] {
  return FACE_PARTS[card["face"] as keyof typeof FACE_PARTS] ?? [];
}

/** A look from what the chain and the element say, under the kind it reads as. `of` is the
 *  definition it reads as, which keys its shade. */
function dressed(graph: Graph, id: Id, card: Settings, style: Settings, kind: string,
                 of: Id, shows: readonly Part[] = parts_of(card)): Look {
  return {
    family: one(style["family"], FAMILIES, PLAIN.family),
    border_width: one(style["border_width"], WIDTHS, width_of(graph, id)),
    border_style: one(style["border_style"], BORDERS, PLAIN.border_style),
    name_font: one(style["name_font"], FONTS, PLAIN.name_font),
    name_weight: one(style["name_weight"], WEIGHTS, PLAIN.name_weight),
    align: one(card["align"], ALIGNS, PLAIN.align),
    height: one(card["height"], HEIGHTS, PLAIN.height),
    shows,
    ...((LARGE_FACES as readonly unknown[]).includes(card["face"])
      ? { face: card["face"] as Look["face"] } : {}),
    ...(sized(card["size"]) ? { size: card["size"] as { w: number; h: number } } : {}),
    ...shaped(graph, id, card),
    ...(card["name"] === "hide" ? { head: false } : {}),
    /** Unsaid, the handle shows only while the card is unnamed. */
    ...((SHOWN as readonly unknown[]).includes(card["alias"])
      ? { alias: card["alias"] === "show" } : {}),
    ...contrast("border_contrast", style["border_contrast"]),
    ...contrast("name_contrast", style["name_contrast"]),
    kind,
    /** A mark of its own, where somebody picked one. */
    ...(icon_named(graph, id) ? { icon: icon_named(graph, id)! } : {}),
    ...hue_of(graph, id, style, of),
  };
}

/** What a card is drawn as: its own `card.shape`, else the `diagram.shape` the layer it sits on
 *  casts its parts as — so a state machine's states read rounder. A group or folder on that
 *  layer passes it through; a diagram nested deeper casts its own. Notation and organization
 *  keep their own. Absent for the plain box. */
function shaped(graph: Graph, id: Id, card: Settings): { shape?: CardShape } {
  /** Notation's definition, or a stand-in for it, is a card like any other: its mark is its
   *  usages'. */
  const def = graph.blocks[id]?.def ? id : resolved(graph, id).stands_in?.id;
  if (def && notation_of(graph, def)) return {};
  let said = card["shape"];
  const part = !is_notation(graph, id) && !is_box(graph, id) && !is_grid(graph, id);
  if (said === undefined && part) {
    let at = graph.blocks[id]?.parent;
    while (at && is_box(graph, at)) at = graph.blocks[at]?.parent;
    said = at ? setting_of(graph, at, "diagram")["shape"] : undefined;
  }
  return said !== "box" && (SHAPES as readonly unknown[]).includes(said)
    ? { shape: said as CardShape } : {};
}

/** What a card is drawn as, read alone: what sizing asks, without a whole look. */
export function card_shape(graph: Graph, id: Id): CardShape | undefined {
  return shaped(graph, id, setting_of(graph, resolved(graph, id).card, "card")).shape;
}

/** The hue a card paints at, absent where nobody gave one. Its own word wins; else its
 *  definition's shade: down the chain from the base, each definition that says a hue takes it, and
 *  each that says none strays from **its parent's shade** by up to half of `vary` either way,
 *  keyed by its id — halving `vary` at each step, so kin read alike and each still reads as
 *  itself. */
function hue_of(graph: Graph, id: Id, style: Settings, of: Id): Record<string, number> {
  const own = graph.blocks[id]?.def ? undefined : graph.blocks[id]?.settings?.["style"]?.["hue"];
  if (typeof own === "number" && Number.isFinite(own)) return { hue: own };
  if (typeof style["hue"] !== "number") return {};
  let hue: number | undefined;
  let vary = 0;
  for (const d of [...isa(graph, of)].reverse()) {
    const said = d.settings?.["style"] ?? {};
    if (typeof said["vary"] === "number") vary = said["vary"];
    if (typeof said["hue"] === "number") hue = said["hue"];
    else if (hue !== undefined && vary) {
      hue += stray(d.id) * vary;
      vary /= 2;
    }
  }
  hue ??= style["hue"] as number;
  return { hue: Math.round((hue + 360) % 360) };
}

/** A small stable hash of an id, taken to a fraction from -1/2 to 1/2. */
function stray(id: Id): number {
  let h = 0;
  for (const c of id) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return (h % 1000) / 999 - 0.5;
}

/** Whether a setting is a size in units the door let through. */
function sized(said: unknown): boolean {
  const s = said as { w?: unknown; h?: unknown } | undefined;
  return !!s && typeof s.w === "number" && typeof s.h === "number";
}

/** One contrast, under its own name, and absent where nobody said. */
function contrast(key: string, value: unknown): Record<string, Contrast> {
  return typeof value === "string" && (CONTRASTS as readonly string[]).includes(value)
    ? { [key]: value as Contrast } : {};
}

/** How one run draws. */
export type Wire = {
  family?: Family;
  hue?: number;
  /** How heavy the run is drawn, and how. */
  border_width?: Width;
  border_style?: Border;
  border_contrast?: Contrast;
  name_font?: Font;
  name_weight?: Weight;
  name_contrast?: Contrast;
  /** What draws at each end: a shape, never a direction. */
  from_arrow?: Arrow;
  to_arrow?: Arrow;
  /** Whether the identity line draws, and whether the handle joins a name somebody did set. */
  name: boolean;
  alias: boolean;
};

/** A run nobody styled: draws its name and keeps its module's look. */
export const BARE: Wire = { name: true, alias: false };

export function wire_of(graph: Graph, id: Id): Wire {
  /** A run or the definition of one. */
  if (!graph.edges[id] && !(def_at(graph, id) && domain_of(graph, id) === "relation")) return BARE;
  const style = setting_of(graph, id, "style");
  const line = setting_of(graph, id, "line");

  return {
    name: one(line["name"], SHOWN, DEFAULTS["line.name"]) === "show",
    alias: one(line["alias"], SHOWN, DEFAULTS["line.alias"]) === "show",
    ...word("family", style["family"], FAMILIES),
    ...word("border_width", style["border_width"], WIDTHS),
    ...word("border_style", style["border_style"], BORDERS),
    ...word("border_contrast", style["border_contrast"], CONTRASTS),
    ...word("name_font", style["name_font"], FONTS),
    ...word("name_weight", style["name_weight"], WEIGHTS),
    ...word("name_contrast", style["name_contrast"], CONTRASTS),
    ...number("hue", style["hue"]),
    ...word("from_arrow", line["from_arrow"], ARROWS),
    ...word("to_arrow", line["to_arrow"], ARROWS),
  };
}

/** **A line's words as drawn**: its name and its handle, each where its look shows it. */
export function words_of(graph: Graph, id: Id): string {
  const wire = wire_of(graph, id);
  return [wire.name ? label_of(graph, id) : "", wire.alias ? alias_of(graph, id, true) : ""]
    .filter(Boolean).join(" ");
}

/** One word from a closed set, absent where nobody said. */
function word(key: string, value: unknown, set: readonly string[]): Record<string, string> {
  return typeof value === "string" && set.includes(value) ? { [key]: value } : {};
}

/** A number the door already bounded, under its own name. */
function number(key: string, value: unknown): Record<string, number> {
  return typeof value === "number" && Number.isFinite(value) ? { [key]: value } : {};
}

/** A look as one string, for anything asking *has this changed*. */
export function look_key(look?: Look | Wire): string {
  if (!look) return "";
  return Object.keys(look).sort()
    .map((k) => {
      const v = (look as Record<string, unknown>)[k];
      return `${k}=${Array.isArray(v) ? v.join("+") : typeof v === "object" ? JSON.stringify(v)
        : String(v)}`;
    })
    .join(";");
}

/** How heavy a border is when the definition has not said. */
function width_of(graph: Graph, id: Id): Width {
  const b = graph.blocks[id];
  if (!b || is_interface(graph, b.id)) return "thin";
  return is_container(graph, id) ? "medium" : "thin";
}

/** What a look says, as the attributes the card table reads: the face's paint. */
export function face_attrs(look: Look): Record<string, unknown> {
  const tinted = look.hue !== undefined;
  return {
    "data-family": tinted ? "tint" : look.family,
    "data-border-width": look.border_width,
    "data-border-style": look.border_style,
    "data-name-font": look.name_font,
    "data-name-weight": look.name_weight,
    "data-align": look.align,
    ...(look.face ? { "data-face": look.face } : {}),
    ...(look.shape ? { "data-shape": look.shape } : {}),
    ...(look.border_contrast ? { "data-border-contrast": look.border_contrast } : {}),
    ...(look.name_contrast ? { "data-name-contrast": look.name_contrast } : {}),
    /** Every identity hue at one lightness and chroma: the ramp holds both. */
    ...(tinted ? { style: { "--card-h": String(look.hue) } } : {}),
  };
}

/** A look's colour alone — its family and tint — for a mark that wears a colour but not a card's
 *  dress: a chip, a swatch, a seat, a tile. */
export function tint_attrs(look: Look | undefined): Tint {
  if (!look) return {};
  const dress = face_attrs(look);
  return { "data-family": dress["data-family"] as string | undefined,
           ...(dress["style"] ? { style: dress["style"] as Record<string, string> } : {}) };
}

/** A run's colour alone: its relation type's family or hue, as a mark wears it. */
export function wire_tint(wire: Wire): Tint {
  return tint_attrs({ ...PLAIN, ...(wire.family ? { family: wire.family } : {}),
                      ...(wire.hue !== undefined ? { hue: wire.hue } : {}) });
}

/** The attributes a colour alone comes to. */
export type Tint = { "data-family"?: string; style?: Record<string, string> };

/** A relation's swatch: its colour and its dash. */
export type Swatch = Tint & { "data-border-style"?: string };

/** **A relation definition's swatch**, the one mark it wears in place of an icon — on its explorer
 *  row (`about.ts` `row_look`), its card and chip header (`derive.ts` `carried`, `map.ts`) and its
 *  well cell; null for anything else. */
export function swatch_of(graph: Graph, id: Id): Swatch | null {
  if (!graph.blocks[id]?.def || domain_of(graph, id) !== "relation") return null;
  const wire = wire_of(graph, id);
  return { ...wire_tint(wire),
           ...(wire.border_style ? { "data-border-style": wire.border_style } : {}) };
}
