/** The pictures in the library: each drawing small, by MndMap, which draws the same ones on a site's pages. */
import { visual, whole } from "mndmap";
import { squared, type Entry, type System } from "@mnd/cards";
import type { Drawing } from "./places";
import { ink_of_card } from "./marks";

const W = 480, H = 270, GAP = 6;
const plain = (text: string) => text.replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`);

/** A card's pages by name, the larger the more there is to read. */
function pages_of(card: Entry): string {
  const top = card.pages?.top ?? [];
  const boxes = squared(top.map((it) => ({ it, n: it.size })), { x: 0, y: 0, w: W + GAP, h: H + GAP });
  return `<svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid meet" font-family="var(--mnd-font)">${boxes.map(({ it, box: b }, i) => {
    const [w, h] = [b.w - GAP, b.h - GAP];
    const size = Math.min(17, (w - 24) / it.name.length * 1.8);
    return `<g><rect x="${b.x}" y="${b.y}" width="${w}" height="${h}" rx="2" fill="var(--mnd-raised)" stroke="var(--mnd-line)"/><rect x="${b.x}" y="${b.y}" width="3" height="${h}" fill="${ink_of_card({ colour: i % 8 + 1 })}"/>`
      + `${size > 8 && h > 24 ? `<text x="${b.x + 13}" y="${b.y + 12 + size * .8}" font-size="${size}" font-weight="600" fill="var(--mnd-ink)">${plain(it.name)}</text>` : ""}</g>`; }).join("")}</svg>`;
}

/** `d` as SVG, its ids prefixed with `name`; "" for one that cannot be drawn so small. */
export function drawing(system: System, core: System, d: Drawing, name: string): string {
  const card = system.cards.find((c) => c.id === d.of);
  try {
    if (d.view === "pages" || d.view === "links") return card ? pages_of(card) : "";
    const deck = visual(core as never, d.view === "flow" ? { layout: "flow", inside: d.of } : d.view === "connections" ? { layout: "around", of: d.of } : { layout: "links", cards: core.cards.find((c) => c.id === d.of)!.kids });
    const slide = deck.slides[0]!;
    return whole(slide, name);
  } catch { return ""; }
}
