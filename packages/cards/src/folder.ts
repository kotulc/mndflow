/** **A folder of cards read as one system** (docs/system-cards.md, *Where cards live*): which of its files
 *  are cards, which is the look, and which only talk about them. Every tool reads a folder by this rule. */

import { join, type System } from "./join.ts";
import { PLAIN_LOOK, read_look } from "./look.ts";
import { read_cards, type Card } from "./read.ts";
import { read_relations } from "./relations.ts";

/** A file by its path in the folder. */
export type File = { name: string; text: string };

const own = (name: string) => name.split(/[\\/]/).at(-1)!;
const LOOK = /^look\.ya?ml$/i;
const RELATIONS = /^relations\.md$/i;
const DECK = /(^|[.-])deck\.md$/i;
/** Pages about the cards, or for an agent: only a card written out in one counts. */
const ABOUT = /^(readme|agents|claude|contributing|changelog|license)\.mdx?$/i;

export const is_look = (name: string): boolean => LOOK.test(own(name));
export const is_relations = (name: string): boolean => RELATIONS.test(own(name));
export const is_deck = (name: string): boolean => DECK.test(own(name));
/** Whether a folder's file is one this reads. */
export const is_card_file = (name: string): boolean => /\.mdx?$/i.test(name) && !is_deck(name) || is_look(name);

export type FolderOptions = { title?: string; description?: string };

/** The files as a system. One that does not read is an error of the system, and the rest is still read. */
export function read_system(files: readonly File[], { title, description }: FolderOptions = {}): System {
  const cards: Card[] = [];
  const failed: System["notes"] = [];
  const sorted = [...files].sort((a, b) => a.name < b.name ? -1 : 1);
  for (const { name, text } of sorted) {
    if (!is_card_file(name) || is_look(name) || is_relations(name)) continue;
    try { cards.push(...read_cards(text, name, { whole: !ABOUT.test(own(name)) })); }
    catch (e) { failed.push({ level: "error", file: name, text: (e as Error).message.replace(`${name}: `, "") }); }
  }
  const [look, said] = [sorted.find((f) => is_look(f.name)), sorted.find((f) => is_relations(f.name))];
  const worn = look ? read_look(look.text, look.name) : PLAIN_LOOK;
  const how = said && read_relations(said.text, said.name);
  const system = join(cards, how ? { ...worn, relations: how.relations, problems: [...worn.problems, ...how.problems] } : worn, { ...(title && { title }), ...(description && { description }) });
  return { ...system, notes: [...failed, ...system.notes] };
}

/** A note as one line: where it is, whose it is, and what to do. */
export function noted({ card, file, line, text }: System["notes"][number]): string {
  return `${file ? `${file}${line ? `:${line}` : ""}  ` : ""}${card ? `${card}: ` : ""}${text}`;
}
