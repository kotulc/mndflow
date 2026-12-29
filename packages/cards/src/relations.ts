/** **How cards relate, in the user's own words** (docs/system-cards.md, *Relations*): `relations.md` beside the cards,
 *  written as cards are. Each heading is a relation: what it means, its color, and other words for it. Without that
 *  file, the standard ones hold. */

import { color_hint, ink_of, type Ink } from "./look.ts";
import { headed } from "./read.ts";
import { items, key, line, nearest } from "./text.ts";

/** Lines worked out and not stated: from inputs and outputs of the same name, a name in another card's text, a link between pages. */
export type Found = "data" | "mention" | "link";
/** `text`: what it means; `words`: what else it is called; `found`: the lines worked out that are of it. */
export type Relation = { name: string; text?: string; ink?: Ink; words?: string[]; found?: Found[] };

/** What people usually mean, to pick from: `mnd relations` lists them. */
export const STANDARD: readonly Relation[] = [
  { name: "depends on", text: "Cannot do its work without the other", ink: { colour: 7 }, words: ["uses", "needs", "requires", "relies on", "calls", "reads", "reads from", "gets from", "runs on", "hosted on", "built with", "asks"] },
  { name: "embeds", text: "Shows or holds the other inside itself", ink: { colour: 3 }, words: ["includes"] },
  { name: "builds", text: "Makes the other, or what it is made of", ink: { colour: 8 }, words: ["makes", "creates", "generates"] },
  { name: "overlays", text: "Lies over the other, and adds to it without changing it", ink: { colour: 6 }, words: ["wraps"] },
  { name: "extends", text: "Adds to what the other can do", ink: { colour: 5 }, words: ["plugs into"] },
  { name: "links to", text: "Points a reader to the other", ink: { colour: 1 }, words: ["points to", "refers to"], found: ["link"] },
  { name: "sends data to", text: "Gives the other something it works with", ink: { colour: 4 }, words: ["sends to", "writes", "writes to", "feeds", "publishes to", "tells"], found: ["data"] },
  { name: "supports", text: "Helps the other do its work", ink: { colour: 2 }, words: ["serves"] },
  { name: "configures", text: "Sets how the other behaves" },
  { name: "tests", text: "Checks that the other works" },
  { name: "documents", text: "Explains the other" },
  { name: "replaces", text: "Takes the place of the other" },
  { name: "mentions", text: "Names the other in passing", found: ["mention"] },
];

const FOUND: Record<string, Found> = { "page links": "link", "links between pages": "link", "inputs and outputs": "data", mentions: "mention" };

/** The relations a file defines, and what in it does not read. One with no color takes the next that none has. */
export function read_relations(text: string, file = "relations.md"): { relations: Relation[]; problems: string[] } {
  const relations: Relation[] = [];
  const problems: string[] = [];
  for (const { title, depth, raw, body } of headed(text)) {
    // The page's own title, over the relations
    if (depth === 1 && !raw.length) continue;
    const at = `${file}: ${title}`;
    if (relations.some((r) => key(r.name) === key(title))) { problems.push(`${at} is there twice`); continue; }
    const out: Relation = { name: line(title).toLowerCase() };
    for (const { key: k, value } of raw) {
      const said = Array.isArray(value) ? value.join(", ") : String(value);
      if (k === "description") out.text = said.replace(/\.$/, "");
      else if (k === "color") { const ink = ink_of(said); if (ink) out.ink = ink; else problems.push(`${at}: no color "${said}"; ${color_hint}`); }
      else if (k === "also") out.words = items(said).map((w) => w.toLowerCase());
      else if (k === "found in") for (const w of items(said)) {
        const found = FOUND[w.toLowerCase()];
        if (found) (out.found ??= []).push(found); else problems.push(`${at}: lines are found in ${Object.keys(FOUND).filter((x) => x !== "links between pages").join(", ")}, not "${w}"`);
      }
      else problems.push(`${at} has no "${k}"; it takes "description", "color", "also" and "found in"`);
    }
    if (!out.text && body) out.text = line(body.split(/\n\s*\n/)[0]!).replace(/\.$/, "");
    relations.push(out);
  }
  if (!relations.length) problems.push(`${file} names no relation. Each is a heading, such as "## depends on", with a line "description: ..."`);
  const taken = new Set(relations.flatMap((r) => r.ink && "colour" in r.ink ? [r.ink.colour] : []));
  const free = [7, 3, 8, 6, 5, 1, 4, 2].filter((n) => !taken.has(n));
  let turn = 0;
  for (const r of relations) if (!r.ink && turn < free.length) r.ink = { colour: free[turn++]! };
  return { relations, problems };
}

/** The relation a line is of: by how it was found, or by the words it opens with, the longest that fit. */
export function relation_of(rules: readonly Relation[], label: string, kind: string): Relation | undefined {
  if (kind !== "said") return rules.find((r) => r.found?.includes(kind as Found));
  const said = line(label).toLowerCase();
  return rules.flatMap((r) => [r.name, ...r.words ?? []].map((w) => ({ r, w: w.toLowerCase() })))
    .filter(({ w }) => said === w || said.startsWith(`${w} `)).sort((a, b) => b.w.length - a.w.length)[0]?.r;
}

/** What to say of words no relation has. */
export function no_relation(rules: readonly Relation[], label: string): string {
  const near = nearest(label, rules.flatMap((r) => [r.name, ...r.words ?? []]));
  return near ? `Did you mean "${near}"?` : `They are: ${rules.map((r) => r.name).join(", ")}`;
}

/** Relations written down as the file they are read from. */
export function relations_file(relations: readonly Relation[], color: (ink: Ink) => string): string {
  const where = Object.fromEntries(Object.entries(FOUND).reverse().map(([w, f]) => [f, w])) as Record<Found, string>;
  return [`# Relations\n\nHow the cards here relate. Change these to what matters to you: a card uses one as a line, such as\n\`${relations[0]?.name ?? "depends on"}: Another card\`.`, ...relations.map((r) => [`## ${r.name}\n`,
    ...(r.text ? [`description: ${r.text}.`] : []), ...(r.ink ? [`color: ${color(r.ink)}`] : []), ...(r.words?.length ? [`also: ${r.words.join(", ")}`] : []),
    ...(r.found?.length ? [`found in: ${r.found.map((f) => where[f]).join(", ")}`] : [])].join("\n"))].join("\n\n") + "\n";
}
