/** **A system as a model MndFlow opens**: each card a block that holds the cards inside it, each type a
 *  definition with its colour and icon, and each line drawn on the layer where its two ends part. */

import { ID_HUES } from "@mnd/glyphs";
import { layer, short, type Entry, type System } from "./join.ts";
import type { Ink } from "./look.ts";
import { slug } from "./text.ts";

type Block = Record<string, unknown> & { id: string };
export type Model = { schema: "1.0"; id: string; graph: { root: string; blocks: Record<string, Block>; edges: Record<string, Block> } };

const hue = (ink: Ink) => "hue" in ink ? ink.hue : ID_HUES[ink.colour - 1]!;
/** Types the engine draws in its own way. */
const BASES: Record<string, string> = { external: "external", outside: "external", person: "actor", actor: "actor", user: "actor", customer: "actor" };

/** What a card says, as the Markdown its block holds: the parts a person wrote, in one order. */
export function body_of(c: Pick<Entry, "purpose" | "inputs" | "outputs" | "maintains" | "facts" | "body" | "sections">): string {
  const list = (name: string, all: string[]) => all.length ? [`**${name}**\n\n${all.map((x) => `- ${x}`).join("\n")}`] : [];
  return [
    ...(c.purpose ? [`**Purpose**\n\n${c.purpose}`] : []),
    ...list("Inputs", c.inputs), ...list("Outputs", c.outputs), ...list("Maintains", c.maintains),
    ...c.facts.map((f) => `**${f.name.replace(/^./, (x) => x.toUpperCase())}**\n\n${f.value}`),
    ...(c.body ? [c.body] : []), ...c.sections.map((s) => `**${s.title}**\n\n${s.body}`),
  ].join("\n\n");
}

export function model_of(system: System): Model {
  const top = "system";
  const blocks: Record<string, Block> = {
    workspace: { id: "workspace", parent: null, name: system.title, ...(system.description && { description: system.description }) },
    [top]: { id: top, parent: "workspace", name: system.title, type: "model", def: {}, order: 1, ...(system.description && { description: system.description }) },
  };
  const id = (card: string) => `${top}.${card}`;
  // The tags and types in use, each defined once
  const tags = [...new Set(system.cards.flatMap((c) => c.tags))];
  if (tags.length) blocks["workspace"]!["library"] = { tags: tags.map((name) => ({ id: `tag.${slug(name)}`, name })) };
  const types = [...new Set(system.cards.flatMap((c) => c.type && !BASES[c.type.toLowerCase()] ? [c.type.toLowerCase()] : []))];
  if (types.length) blocks["types"] = { id: "types", parent: "workspace", type: "folder", tree: "definitions", name: "Types", order: 2 };
  types.forEach((type, i) => {
    const like = system.cards.filter((c) => c.type?.toLowerCase() === type);
    const ink = like[0]!.ink;
    const shared = ink && like.every((c) => JSON.stringify(c.ink) === JSON.stringify(ink));
    blocks[`type.${slug(type)}`] = { id: `type.${slug(type)}`, parent: "types", type: "block", def: {}, name: type, order: i + 1,
      settings: { card: { icon: like[0]!.icon }, ...(shared && { style: { hue: hue(ink) } }) } };
  });

  system.cards.forEach((c, i) => {
    const type = c.type?.toLowerCase();
    const body = body_of(c);
    const values = [...(c.url ? [{ name: "address", value: c.url }] : []), ...(c.repo ? [{ name: "repo", value: c.repo }] : [])];
    blocks[id(c.id)] = {
      id: id(c.id), parent: c.parent ? id(c.parent) : top, name: c.name, order: i + 1,
      ...(type && { type: BASES[type] ?? `type.${slug(type)}` }),
      ...(c.description && { description: c.description }), ...(body && { body }),
      ...(c.tags.length && { tags: c.tags.map((t) => `tag.${slug(t)}`) }),
      ...(values.length && { values }),
      settings: { card: { icon: c.icon, ...(c.status && { status: c.status }) }, ...(c.ink && { style: { hue: hue(c.ink) } }) },
    };
  });

  const edges: Record<string, Block> = {};
  for (const at of [undefined, ...system.cards.filter((c) => c.kids.length).map((c) => c.id)]) {
    layer(system, at).lines.forEach((l, i) => {
      const own = `${id(l.from)}.to.${l.to}`;
      edges[own] = { id: own, from: id(l.from), to: id(l.to), order: i + 1, ...(l.label && { name: short(l.label) }),
        settings: { line: { dir: "forward" }, ...(l.kind === "mention" && { style: { border_style: "dotted" } }) } };
    });
  }
  return { schema: "1.0", id: "workspace", graph: { root: "workspace", blocks, edges } };
}
