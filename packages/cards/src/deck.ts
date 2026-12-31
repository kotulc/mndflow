/** **A deck drafted from a system**: a Markdown page MndMap plays, its slides chosen by what the cards
 *  say. It names the cards and never repeats them, so it stays right as they change; written out, it is
 *  its author's to reorder and reword. */

import { around, flow_of, front, layer, short, type Entry, type System } from "./join.ts";

/** Lines told one by one on a slide, and cards given a slide each. */
const TOLD = 8;
const EACH = 12;

const list = (cards: readonly Entry[]) => `[${cards.map((c) => c.id).join(", ")}]`;
const block = (...lines: string[]) => ["```mndmap", ...lines, "```"].join("\n");
const quote = (text: string) => JSON.stringify(text);

/** One line as a sentence. */
function told(system: System, l: { from: string; to: string; label: string; kind: string }): string {
  const name = (id: string) => system.cards.find((c) => c.id === id)!.name;
  if (l.kind === "data") return `${name(l.from)} gives ${name(l.to)} ${short(l.label)}.`;
  return l.label ? `${name(l.from)} ${short(l.label)} ${name(l.to)}.` : `${name(l.from)} works with ${name(l.to)}.`;
}

/** The slides that show how the cards inside `parent` connect. */
function connected(system: System, title: string, text: string, parent?: string): string[] {
  // Of the whole system, the cards outside it that its own name are drawn too
  const { cards, lines } = layer(system, parent, { near: !!parent && parent === front(system) });
  const drawn = cards.filter((c) => lines.some((l) => l.from === c.id || l.to === c.id));
  if (drawn.length < 2) return [];
  const steps = lines.filter((l) => l.kind !== "mention").slice(0, TOLD);
  return [`## ${title}\n\n${text}\n\n${block("layout: links", `cards: ${list(drawn)}`,
    ...(steps.length > 1 ? ["builds:", ...steps.flatMap((l) => [`  - mark: [${l.from}, ${l.to}, ${l.from}->${l.to}]`, `    text: ${quote(told(system, l))}`])] : []))}`];
}

/** The slide that follows the work through the cards inside `parent`, a card at a time in the order it reaches them. */
function flowing(system: System, title: string, text: string, parent?: string): string[] {
  const flow = flow_of(system, parent);
  if (!flow || flow.cards.length < 2) return [];
  const { cards, ends, lines } = flow;
  const name = (id: string) => [...cards, ...ends].find((x) => x.id === id)!.name;
  const told = new Set<string>(ends.filter((e) => e.side === "in").map((e) => e.id));
  const steps: string[] = [];
  for (let left = [...cards]; left.length;) {
    // The next is one that waits for no other; in a ring, the first
    const c = left.find((x) => lines.every((l) => l.to !== x.id || told.has(l.from))) ?? left[0]!;
    left = left.filter((x) => x !== c);
    told.add(c.id);
    const into = lines.filter((l) => l.to === c.id);
    const [takes, gives] = [[...new Set(into.map((l) => l.label || name(l.from)))], [...new Set(lines.filter((l) => l.from === c.id).flatMap((l) => (l.label || name(l.to)).split(", ")))]];
    const and = (x: string[]) => x.length > 1 ? `${x.slice(0, -1).join(", ")} and ${x.at(-1)}` : x[0];
    const say = [takes.length && `takes ${and(takes)}`, gives.length && `gives ${and(gives)}`].filter(Boolean).join(" and ");
    steps.push(`  - mark: [${[c.id, ...into.map((l) => `${l.from}->${l.to}`)].join(", ")}]`, `    text: ${quote(`${c.name} ${say}.`)}`);
  }
  return [`## ${title}\n\n${text}\n\n${block("layout: flow", ...(parent ? [`inside: ${parent}`] : []), "builds:", ...steps)}`];
}

/** What a slide of a story shows: one of a system's diagrams, or (`card`) one card with what goes in and comes out. */
export type Scene = { view: "flow" | "relations" | "map" | "around" | "pages" | "links" | "card"; of?: string; title?: string; text?: string };

/** A scene as a slide's Markdown, or nothing where the system has no such thing to show. */
export function scene(system: System, { view, of, title, text }: Scene): string {
  const card = of ? system.cards.find((c) => c.id === of) : undefined;
  const name = card?.name ?? system.title;
  const head = (usual: string, says: string) => [title ?? usual, text ?? says] as const;
  if (view === "flow") return flowing(system, ...head(`How ${name} works`, "What goes in, what each part passes on, and what comes out."), of)[0] ?? "";
  if (view === "relations") return connected(system, ...head(`How ${name}'s parts relate`, "Each line says how one relates to another."), of)[0] ?? "";
  if (view === "card") return card ? `## ${title ?? name}\n\n${text ?? card.description ?? ""}\n\n${block("layout: profile", `cards: [${card.id}]`)}` : "";
  if (view === "around") {
    if (!card || !around(system, card.id).lines.length) return "";
    const [t, s] = head(`Around ${name}`, `Everything ${name} works with.`);
    return `## ${t}\n\n${s}\n\n${block("layout: around", `of: ${card.id}`)}`;
  }
  const kids = system.cards.filter((c) => !c.outside && (view === "map" ? !c.is : !!c.is) && (of ? c.parent === of : view === "map" ? !c.parent : true));
  if (!kids.length) return "";
  if (view === "map") { const [t, s] = head(`What ${name} holds`, "Everything in it. Open a card to read it."); return `## ${t}\n\n${s}\n\n${block("layout: map", ...(of ? [`inside: ${of}`] : []))}`; }
  // Pages are no part of what a site publishes of its cards, so they are written out
  const [t, s] = head(`${name}'s pages`, "What there is to read.");
  return `## ${t}\n\n${s}\n\n${block("layout: cards")}\n\n${kids.slice(0, EACH).map((k) => `### ${k.name}\n\n${k.description ?? ""}`.trim()).join("\n\n")}`;
}

/** How many slides the deck of a system has: its title's, then one for each heading. */
export const slides_in = (system: System) => 1 + (deck_of(system).match(/^## /gm)?.length ?? 0);

export function deck_of(system: System, { source = "system.json" } = {}): string {
  // Where one card holds all the rest, the walk is through what it holds
  const all = front(system);
  const top = layer(system, all).cards.filter((c) => !c.outside);
  const own = system.cards.filter((c) => !c.outside);
  const slides: string[] = [];
  if (top.length > 1) slides.push(`## At a glance\n\n${top.length > 9 ? "Open a card to read it." : "What each part is."}\n\n${block(`layout: ${top.length > 9 ? "cards" : "grid"}`, `cards: ${list(top)}`)}`);
  slides.push(...flowing(system, "How it flows", "What goes in, what each passes on, and what comes out.", all));
  slides.push(...connected(system, "How they relate", "Each line says how one relates to another.", all));
  // Each card, then its parts together: a part has a slide of its own only where it holds more
  for (const c of own.filter((c) => c.id !== all && (c.parent === all || c.kids.length)).slice(0, EACH)) {
    slides.push(`## ${c.name}\n\n${c.description ?? ""}\n\n${block("layout: profile", `cards: [${c.id}]`)}`);
    if (c.kids.length) {
      const kids = own.filter((k) => k.parent === c.id);
      const joined = connected(system, `Inside ${c.name}`, "The parts it is made of.", c.id);
      slides.push(...(joined.length ? joined : [`## Inside ${c.name}\n\nThe parts it is made of.\n\n${block("layout: grid", `cards: ${list(kids)}`)}`]));
    }
  }
  // The same questions, asked of each
  const full = top.filter((c) => c.purpose && (c.inputs.length || c.outputs.length));
  if (full.length > 1) slides.push(`## Side by side\n\nThe same questions, asked of each.\n\n${block("layout: compare", `cards: ${list(full.slice(0, 4))}`)}`);
  const stood = own.filter((c) => c.status);
  if (new Set(stood.map((c) => c.status)).size > 1) slides.push(`## Where things stand\n\nWhat is done, and what comes next.\n\n${block("layout: board", "by: status", `cards: ${list(stood)}`)}`);
  return [`---\ntitle: ${quote(system.title)}\n${system.description ? `description: ${quote(system.description)}\n` : ""}system: ${source}\n---`,
    `# ${system.title}`, ...(system.description ? [system.description] : ["A walk through the system, a card at a time."]), ...slides].join("\n\n") + "\n";
}
