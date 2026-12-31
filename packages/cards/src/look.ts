/** **One look for every tool** (docs/system-cards.md, *Look*): which colour and icon a card wears, by its
 *  own word, else its tags', else its type's. Kept in one file, `look.yaml`, that the diagram, the deck,
 *  the site and the index all read, so a card is the same card wherever it is met. */

import { is_status, type IconName, type Status, known } from "@mnd/glyphs";
import { parse } from "yaml";
import type { Relation } from "./relations.ts";
import { key, line, nearest } from "./text.ts";

/** The suite's identity colours by name, in the order of `ID_HUES`. */
export const COLORS = ["cyan", "red", "purple", "yellow", "green", "pink", "blue", "orange"] as const;

/** Icons by the words people use for them; any icon of `@mnd/glyphs` goes by its own name too. */
export const ICONS: Record<string, IconName> = {
  search: "about_search", web: "about_globe", site: "about_globe", globe: "about_globe", slides: "about_slides",
  graph: "about_graph", hub: "about_hub", feed: "about_feed", cloud: "about_cloud", chart: "about_chart",
  clock: "about_clock", mail: "about_mail", money: "about_money", agent: "about_agent", device: "about_device",
  book: "about_book", people: "about_people", bolt: "about_bolt", person: "role_actor", box: "role_leaf",
  package: "code_package", component: "code_component", code: "content_code", function: "code_function",
  database: "data", document: "data_document", file: "data_file", queue: "data_queue", table: "role_table",
  folder: "role_folder", tag: "tag", key: "key", lock: "locked", gear: "settings", image: "content_image",
  receipt: "kind_receipt", parcel: "kind_parcel", truck: "kind_truck", store: "kind_store", ledger: "kind_ledger",
  mnd: "mnd", flow: "role_flow", tree: "role_root", outside: "role_external", layers: "role_region",
};

/** What a type wears when the look file does not say: found by any word of the type. */
const USUAL: Record<string, string> = {
  service: "bolt", api: "bolt", backend: "bolt", server: "bolt", site: "web", website: "web", web: "web", frontend: "web",
  hub: "hub", gateway: "hub", app: "device", application: "device", client: "device", mobile: "device",
  library: "package", package: "package", module: "package", tool: "gear", engine: "gear", process: "gear", job: "gear",
  component: "component", database: "database", data: "database", store: "database", storage: "database", dataset: "database",
  queue: "queue", stream: "queue", index: "search", search: "search", person: "person", user: "person", customer: "person", role: "person",
  team: "people", group: "people", organization: "people", organisation: "people", agent: "agent", model: "graph", graph: "graph",
  document: "document", report: "chart", dashboard: "chart", analytics: "chart", schedule: "clock", security: "lock", auth: "lock",
  external: "outside", outside: "outside", vendor: "outside", cloud: "cloud", infrastructure: "cloud", presentation: "slides", player: "slides",
  payment: "money", payments: "money", finance: "money", mail: "mail", email: "mail", notification: "mail", docs: "book", guide: "book",
};

/** What statuses may also be called. */
const STATUSES: Record<string, Status> = {
  live: "done", complete: "done", completed: "done", built: "done", shipped: "done", stable: "done", running: "done",
  "in progress": "active", building: "active", wip: "active", draft: "active", beta: "active", doing: "active",
  waiting: "blocked", "on hold": "blocked", paused: "blocked", stuck: "blocked",
  idea: "planned", proposed: "planned", next: "planned", todo: "planned", later: "planned", future: "planned",
};

/** A colour: an identity 1..8, which follows the theme, or an exact hue. */
export type Ink = { colour: number } | { hue: number };
export type Rule = { name: string; label?: string; ink?: Ink; icon?: IconName };
/** `by`: what colours a card that says no colour itself; unsaid, its type where types tell the cards
 *  apart, else each card its own. `relations`: those a file defines (`relations.ts`); unsaid, the standard ones. */
export type Look = { by?: "type" | "tag" | "card" | "none"; cards: Rule[]; types: Rule[]; tags: Rule[]; relations?: Relation[]; show?: Shown[]; problems: string[] };

/** What a card's face may show under its name and icon, which it always has. */
export const SHOWN = ["type", "status", "description", "tags", "parts"] as const;
export type Shown = (typeof SHOWN)[number];
/** What it shows unless the look says: all but its status, which most cards of a system share. */
export const USUAL_FACE: Shown[] = SHOWN.filter((x) => x !== "status");

export const PLAIN_LOOK: Look = { cards: [], types: [], tags: [], problems: [] };

/** A colour as written: a name, 1..8, or a hue (`hue 200`). */
export function ink_of(said: unknown): Ink | undefined {
  const text = line(String(said ?? "")).toLowerCase();
  const at = (COLORS as readonly string[]).indexOf(text === "magenta" ? "pink" : text === "violet" ? "purple" : text === "teal" ? "cyan" : text);
  if (at >= 0) return { colour: at + 1 };
  if (/^[1-8]$/.test(text)) return { colour: Number(text) };
  const hue = /^hue\s*(\d{1,3})$/.exec(text);
  return hue && Number(hue[1]) <= 360 ? { hue: Number(hue[1]) } : undefined;
}

export function icon_of(said: unknown): IconName | undefined {
  const text = String(said ?? "").trim().toLowerCase();
  return Object.hasOwn(ICONS, text) ? ICONS[text] : known(text) ? text : undefined;
}

/** The icon a type usually wears. */
export function usual_icon(type: string | undefined): IconName | undefined {
  const word = line(type ?? "").toLowerCase().split(/[^\p{L}]+/u).reverse().find((w) => Object.hasOwn(USUAL, w));
  return word ? ICONS[USUAL[word]!] : undefined;
}

export function status_of(said: string | undefined): Status | undefined {
  const text = line(said ?? "").toLowerCase().replace(/[-_]/g, " ");
  return is_status(text) ? text : Object.hasOwn(STATUSES, text) ? STATUSES[text] : undefined;
}

export const color_hint = `a color is ${COLORS.join(", ")}, a number 1 to 8, or an exact hue such as "hue 200"`;
export function icon_hint(said: string): string {
  const near = nearest(said, Object.keys(ICONS));
  return near ? `did you mean ${near}?` : `the icons are ${Object.keys(ICONS).join(", ")}`;
}

/** **The look file read**: `color by`, then a line for each type or tag, `engine: blue gear`, or
 *  `{ color, icon, name }`. What does not read is named, and the rest is used. */
export function read_look(text: string, file = "look.yaml"): Look {
  const look: Look = { cards: [], types: [], tags: [], problems: [] };
  let got: unknown;
  try { got = parse(text) ?? {}; } catch (e) { look.problems.push(`${file} does not read: ${(e as Error).message.split("\n")[0]}`); return look; }
  if (typeof got !== "object" || Array.isArray(got)) { look.problems.push(`${file} holds settings, such as "color by: type"`); return look; }
  for (const [k, value] of Object.entries(got as Record<string, unknown>)) {
    const what = k.toLowerCase().replace(/[_-]/g, " ").replace("colour", "color");
    if (what === "color by") {
      if (["type", "tag", "card", "none"].includes(String(value))) look.by = value as Look["by"];
      else look.problems.push(`${file}: "color by" is type, tag, card or none, not ${String(value)}`);
    } else if (what === "types" || what === "tags" || what === "cards") {
      for (const [name, said] of rows_of(value)) look[what].push(rule(name, said, `${file}: ${name}`, look.problems));
    } else if (what === "relations") {
      look.problems.push(`${file}: relations are defined in a file of their own, relations.md`);
    } else if (what === "show") {
      const said = (Array.isArray(value) ? value : String(value ?? "").split(",")).map((x) => line(String(x)).toLowerCase()).filter((x) => x && x !== "none");
      const odd = said.filter((x) => !(SHOWN as readonly string[]).includes(x));
      if (odd.length) look.problems.push(`${file}: a card can show ${SHOWN.join(", ")}, not ${odd.join(", ")}`);
      look.show = SHOWN.filter((x) => said.includes(x));
    } else look.problems.push(`${file} has no "${k}"; it takes "color by", "cards", "types", "tags" and "show"`);
  }
  return look;
}

/** A mapping's rows, or a list's names, each with nothing said of it. */
const rows_of = (value: unknown): [string, unknown][] => Array.isArray(value) ? value.map((n) => [String(n), null]) : Object.entries((value ?? {}) as Record<string, unknown>);

function rule(name: string, said: unknown, at: string, problems: string[]): Rule {
  const out: Rule = { name };
  const take = (what: "color" | "icon", v: unknown) => {
    const got = what === "color" ? ink_of(v) : icon_of(v);
    if (!got) problems.push(`${at}: no ${what} "${String(v)}"; ${what === "color" ? color_hint : icon_hint(String(v))}`);
    else if (what === "color") out.ink = got as Ink;
    else out.icon = got as IconName;
  };
  if (said && typeof said === "object") {
    const v = said as Record<string, unknown>;
    if (v["color"] ?? v["colour"]) take("color", v["color"] ?? v["colour"]);
    if (v["icon"]) take("icon", v["icon"]);
    if (v["name"]) out.label = line(String(v["name"]));
  } else if (said !== null && said !== undefined) {
    // `blue gear`: a color, an icon, or both in either order
    const text = String(said).trim();
    for (const w of /^hue\s*\d+$/i.test(text) ? [text] : text.split(/[\s,]+/)) {
      if (ink_of(w)) out.ink = ink_of(w)!;
      else if (icon_of(w)) out.icon = icon_of(w)!;
      else problems.push(`${at}: "${w}" is no color and no icon; ${color_hint}; ${icon_hint(w)}`);
    }
  }
  return out;
}

export const rule_for = (rules: readonly Rule[], name: string | undefined): Rule | undefined =>
  name ? rules.find((r) => key(r.name) === key(name)) : undefined;
