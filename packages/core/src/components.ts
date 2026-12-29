/** The module contract: what a module publishes, and what validates it. */

import { BASE_RELATIONS, BLOCK_MODULES, DIRS, type Components } from "./types";

/** What a definition holds under one component's key. */
export type Settings = Record<string, unknown>;

/** One published component. `check` answers the same question an action's does — why this would not
 *  work, in words, or null. */
export type Component = {
  name: string;
  check: (config: Settings) => string | null;
};

const held = new Map<string, Component>();

/** Publish components, at load and before any log is read. */
export function publish(...list: Component[]): void {
  for (const c of list) held.set(c.name, c);
}

/** Everything this build knows how to validate. */
export function components(): Component[] {
  return [...held.values()].sort((a, b) => a.name.localeCompare(b.name));
}

export function component(name: string): Component | null {
  return held.get(name) ?? null;
}

/** What a set of settings says that this build cannot read, key by key. */
export function unreadable(settings: Components | undefined): { key: string; why: string }[] {
  const out: { key: string; why: string }[] = [];
  for (const [key, config] of Object.entries(settings ?? {})) {
    const c = held.get(key);
    if (!c) continue;
    const why = !config || typeof config !== "object" || Array.isArray(config)
      ? `\`${key}\` has to be a set of settings`
      : c.check(config);
    if (why) out.push({ key, why });
  }
  return out;
}

// ---------------------------------------------------------------- the checks

const one_of = (key: string, value: unknown, set: readonly string[]): string | null =>
  value === undefined || (typeof value === "string" && set.includes(value))
    ? null : `\`${key}\` has to be one of ${set.join(", ")}`;

/** A number inside a range. Finite, because `NaN` and infinity both survive `typeof` and neither is
 *  a hue. */
const within = (key: string, value: unknown,
                range: { min: number; max: number }): string | null =>
  value === undefined
  || (typeof value === "number" && Number.isFinite(value)
      && value >= range.min && value <= range.max)
    ? null : `\`${key}\` has to be a number from ${range.min} to ${range.max}`;

/** A size in units: two whole numbers. */
const sized = (key: string, value: unknown): string | null => {
  if (value === undefined) return null;
  const s = value as { w?: unknown; h?: unknown };
  return value && typeof value === "object" && Number.isInteger(s.w) && Number.isInteger(s.h)
    && (s.w as number) > 0 && (s.h as number) > 0
    ? null : `\`${key}\` has to be a width and a height in units`;
};

const words = (key: string, value: unknown): string | null =>
  value === undefined || (Array.isArray(value) && value.every((v) => typeof v === "string"))
    ? null : `\`${key}\` has to be a list of names`;

/** An unknown key is refused rather than ignored. */
const stray = (name: string, config: Settings, known: readonly string[]): string | null => {
  const odd = Object.keys(config).find((k) => !known.includes(k));
  return odd ? `\`${name}\` knows nothing about \`${odd}\`` : null;
};




/** Whether a writing is drawn at all. */
export const SHOWN = ["show", "hide"] as const;

/** Which end of the card its writing reads from. */
export const ALIGNS = ["left", "center", "right"] as const;

/** Whether a card is the size its face says, or keeps whatever size it was given. */
export const HEIGHTS = ["uniform", "free"] as const;

/** What a card's large face shows under its name, in the order said. */
export const PARTS = ["attributes", "behaviours", "body", "preview"] as const;

/** Where a card stands: the names of `@mnd/glyphs` `STATUS_ICON`. */
export const STATUSES = ["done", "active", "blocked", "planned"] as const;

/** The large faces: each an engine renderer mapping what a card has onto how it reads — a
 *  `table` of its attributes with its body under it, a `document` of its body, a `picture` of
 *  what its source points at. Unsaid, a card has no large face: its name is the whole of it. */
export const LARGE_FACES = ["table", "class", "document", "picture", "text"] as const;

/** What each large face shows, in order. */
export const FACE_PARTS: Record<(typeof LARGE_FACES)[number], readonly (typeof PARTS)[number][]> = {
  table: ["attributes", "body"], class: ["attributes", "behaviours"], document: ["body"],
  picture: ["preview"], text: [],
};

/** What a card is drawn as: the plain box, slightly rounder, or a notation's mark — a decision's
 *  diamond, a start's dot, an end's ringed dot. */
export const SHAPES = ["box", "round", "diamond", "dot", "ring"] as const;

/** Which size a layer draws its cards at: the name and marks alone, or what they say. */
export const CARDS = ["small", "large"] as const;

/** The layer views a kind may name with `diagram.view`, where its block can feed them. Closed, like
 *  `card.face`: a name outside this set opens the block on the view its kind gives, never
 *  refused. */
export const NAMED_VIEWS = ["internal", "allocation", "class", "er", "records"] as const;

/** The views that are projections: they draw what a block holds and write nothing back. */
export const DIAGRAM_VIEWS = ["class", "er", "registry", "records"] as const;

/** The named families a definition may pick from. */
export const FAMILIES = ["primary", "secondary", "neutral", "muted",
                         "away", "note"] as const;

/** The hue angle a usage paints itself with, in degrees, when a named family is not what was
 *  wanted. */
export const HUE = { min: 0, max: 360 } as const;

/** How far, in degrees, each definition under one that varies strays from the hue it inherits:
 *  half either way, keyed by its id, so kin read alike and each still reads as itself. */
export const VARY = { min: 0, max: 180 } as const;

/** The answers that are ranges rather than sets. */
export const NUMBERS: readonly string[] = ["hue", "vary"];

/** How heavy a border is. Three steps, and the first is the ordinary one. */
export const WIDTHS = ["thin", "medium", "thick"] as const;

/** How a border is drawn: styles that read at one pixel. */
export const BORDERS = ["solid", "dashed", "dotted", "double", "none"] as const;

/** How heavily the name is set. */
export const WEIGHTS = ["light", "normal", "bold"] as const;

/** How a writing is faced. One value, not three flags. */
export const FONTS = ["none", "italic", "underline", "strike"] as const;

/** What draws at one end of a run. */
export const ARROWS = ["none", "arrow", "open", "hollow", "diamond"] as const;

/** How far a border or a writing stands out from the card behind it. */
export const CONTRASTS = ["faint", "soft", "strong", "full"] as const;

/** What a card draws where nobody has said — the app's own answer, as against a definition's or an
 *  element's. */
export const DEFAULTS = {
  "card.align": "left",
  "card.height": "uniform",
  "line.name": "show",
  "line.alias": "hide",
  "style.family": "neutral",
  "style.border_width": "thin",
  "style.border_style": "solid",
  "style.name_font": "none",
  "style.name_weight": "normal",
} as const;

/** The drawing keys, as against what a thing is held to. */
export const DRAWN: readonly string[] = ["card", "style", "line"];

/** What each module honours, and the keys it owns of its own. */
const CARD: readonly string[] = ["card", "style", "allows", "holder", "diagram", "tie",
                                 "records"];
const WIRE: readonly string[] = ["line", "style", "allows"];

const MODULES: Record<string, { honours: readonly string[]; keys: readonly string[] }> = {
  ...Object.fromEntries(BLOCK_MODULES.map((m) => [m, { honours: CARD, keys: [] }])),
  ...Object.fromEntries(BASE_RELATIONS.map((m) => [m, { honours: WIRE, keys: [] }])),
};

/** One namespace for both groups, so a name may mean one thing. */
const shared = BLOCK_MODULES.filter((m) => BASE_RELATIONS.includes(m));
if (shared.length) throw new Error(`names shared by both groups: ${shared.join(", ")}`);

/** Which components this module honours. */
export function honours(module: string): readonly string[] {
  return MODULES[module]?.honours ?? CARD;
}

const block: Component = {
  name: "block",
  check: (config) => {
    /** `behaviour` says a kind is a method of what holds it, whatever module it runs. */
    const { behaviour, ...said } = config;
    if (behaviour !== undefined && typeof behaviour !== "boolean") {
      return "`block.behaviour` has to be true or false";
    }
    if (said["module"] === undefined) return stray("block", said, ["module"]);
    const named = BLOCK_MODULES.includes(String(said["module"]) as never)
      ? MODULES[String(said["module"])] : undefined;
    if (!named) return `\`block.module\` has to be one of ${BLOCK_MODULES.join(", ")}`;
    const { module: _named, ...rest } = said;
    return stray(String(said["module"]), rest, named.keys);
  },
};

/** What a card is made of, as against how it is painted (`style`). */
const card: Component = {
  name: "card",
  check: (config) =>
    one_of("card.align", config["align"], ALIGNS)
    /** `alias` shows or hides the handle; unsaid, it shows only while unnamed. */
    ?? one_of("card.alias", config["alias"], SHOWN)
    ?? one_of("card.height", config["height"], HEIGHTS)
    /** `name` hides the large face's head, so what it shows is the whole card. */
    ?? one_of("card.name", config["name"], SHOWN)
    /** `face` is which large face it draws with; `size` its size. */
    ?? one_of("card.face", config["face"], LARGE_FACES)
    ?? sized("card.size", config["size"])
    /** `shape` is what it is drawn as. */
    ?? one_of("card.shape", config["shape"], SHAPES)
    /** `status` is where it stands, said by the card itself, over any its colormap gives. */
    ?? one_of("card.status", config["status"], STATUSES)
    ?? stray("card", config, ["align", "icon", "alias", "height", "name",
                              "face", "size", "shape", "status"]),
};

/** How a card is painted: its colour, its border, and its name. */
const style: Component = {
  name: "style",
  check: (config) =>
    one_of("style.family", config["family"], FAMILIES)
    ?? one_of("style.border_width", config["border_width"], WIDTHS)
    ?? one_of("style.border_style", config["border_style"], BORDERS)
    ?? one_of("style.border_contrast", config["border_contrast"], CONTRASTS)
    ?? one_of("style.name_font", config["name_font"], FONTS)
    ?? one_of("style.name_weight", config["name_weight"], WEIGHTS)
    ?? one_of("style.name_contrast", config["name_contrast"], CONTRASTS)
    /** `hue` wins over `family` where both are said, so a preset can be nudged without first being
     *  cleared. */
    ?? within("style.hue", config["hue"], HUE)
    ?? within("style.vary", config["vary"], VARY)
    ?? stray("style", config, ["family", "hue", "vary",
                               "border_width", "border_style", "border_contrast",
                               "name_font", "name_weight", "name_contrast"]),
};

/** What a run is and draws: which way it points, a head at each end, and whether it says its own
 *  name. */
const line: Component = {
  name: "line",
  check: (config) =>
    one_of("line.dir", config["dir"], DIRS)
    ?? one_of("line.from_arrow", config["from_arrow"], ARROWS)
    ?? one_of("line.to_arrow", config["to_arrow"], ARROWS)
    /** The identity line, exactly as a card asks it. */
    ?? one_of("line.name", config["name"], SHOWN)
    ?? one_of("line.alias", config["alias"], SHOWN)
    /** `module` tie runs it straight, never routed. Granted by *is tie*. */
    ?? one_of("line.module", config["module"], BASE_RELATIONS)
    ?? stray("line", config, ["dir", "from_arrow", "to_arrow", "name", "alias", "module"]),
};


/** What may attach to or be held by a usage. Refused at the gesture, never repaired. */
const allows: Component = {
  name: "allows",
  check: (config) => {
    for (const key of ["ports", "holds", "heads"]) {
      const said = config[key];
      if (said === undefined || typeof said === "boolean") continue;
      const wrong = words(`allows.${key}`, said);
      if (wrong) return wrong;
    }
    const ends = config["ends"];
    if (ends !== undefined) {
      if (!ends || typeof ends !== "object") return "`allows.ends` has to be two lists of names";
      const e = ends as Settings;
      const wrong = words("allows.ends.from", e["from"]) ?? words("allows.ends.to", e["to"])
        ?? stray("allows.ends", e, ["from", "to", "fromFlow", "toFlow"]);
      if (wrong) return wrong;
    }
    const degree = config["degree"];
    if (degree !== undefined) {
      if (!degree || typeof degree !== "object") return "`allows.degree` counts in and out";
      const wrong = stray("allows.degree", degree as Settings, ["in", "out"]);
      if (wrong) return wrong;
    }
    for (const key of ["values", "records"]) {
      if (config[key] !== undefined && typeof config[key] !== "boolean") {
        return `\`allows.${key}\` is a yes or a no`;
      }
    }
    return stray("allows", config, ["ports", "holds", "heads", "values", "records", "degree",
                                    "ends"]);
  },
};


/** **How a diagram kind draws what it holds** (2026-11-06): its view, how it places its parts,
 *  and the face and shape they take where theirs say none; and **how its files are written**
 *  (`file`, 2026-11-15): by key, the schema's key it spells (`as`), the type a bare item takes
 *  (`type`), and whether such an item stands for a definition (`defs`). A definition's, never a
 *  usage's. An unknown placing is drawn as `auto`, never refused: a newer package names placings
 *  an older build has not got. */
const diagram: Component = {
  name: "diagram",
  check: (config) =>
    (config["placing"] === undefined || typeof config["placing"] === "string"
      ? null : "`diagram.placing` has to be a name")
    ?? (config["view"] === undefined || typeof config["view"] === "string"
      ? null : "`diagram.view` has to be a name")
    ?? one_of("diagram.cards", config["cards"], CARDS)
    ?? one_of("diagram.shape", config["shape"], SHAPES)
    ?? file_of(config["file"])
    ?? stray("diagram", config, ["placing", "cards", "view", "shape", "file"]),
};

/** A kind's `diagram.file`: each key a map of `as` and `type` (names), `defs` (true or false) and
 *  `ends` (names). */
function file_of(file: unknown): string | null {
  if (file === undefined) return null;
  if (!file || typeof file !== "object") return "`diagram.file` has to be a map of keys";
  for (const [key, one] of Object.entries(file as Record<string, Record<string, unknown>>)) {
    if (!one || typeof one !== "object") return `\`diagram.file.${key}\` has to be a map`;
    for (const k of ["as", "type"]) {
      if (one[k] !== undefined && typeof one[k] !== "string") {
        return `\`diagram.file.${key}.${k}\` has to be a name`;
      }
    }
    if (one["defs"] !== undefined && typeof one["defs"] !== "boolean") {
      return `\`diagram.file.${key}.defs\` has to be true or false`;
    }
    const ends = one["ends"];
    if (ends !== undefined && !(Array.isArray(ends) && ends.every((e) => typeof e === "string"))) {
      return `\`diagram.file.${key}.ends\` has to be a list of names`;
    }
  }
  return null;
}

/** What a block made from, or dropped on, another is linked to it by: a relation definition. */
const tie: Component = {
  name: "tie",
  check: (config) =>
    (config["type"] === undefined || typeof config["type"] === "string"
      ? null : "`tie.type` has to be a relation definition")
    ?? stray("tie", config, ["type"]),
};

/** How a block draws what it holds: `inline` on the layer it sits on, rather than behind its card,
 *  `matrix` seated in cells, `band` across the layer, and a grid's `lifelines` down each column
 *  from its head. Granted by *is group*, *is grid* and *is region*. */
const HOLDER = ["inline", "matrix", "band", "lifelines"];
const holder: Component = {
  name: "holder",
  check: (config) =>
    HOLDER.map((k) => config[k] === undefined || typeof config[k] === "boolean"
      ? null : `\`holder.${k}\` has to be true or false`).find(Boolean)
    ?? stray("holder", config, HOLDER),
};

/** What a collection's records are: rows answering the attributes of `of`, a block definition. */
const records: Component = {
  name: "records",
  check: (config) =>
    (config["of"] === undefined || typeof config["of"] === "string"
      ? null : "`records.of` has to be a definition")
    ?? stray("records", config, ["of"]),
};

/** What this build publishes. */
publish(allows, block, card, diagram, holder, line, records, style, tie);
