/** The pictures in the library: each drawing small, by MndMap, which draws the same ones on a site's pages. */
import { visual, whole } from "mndmap";
import type { Entry, System } from "@mnd/cards";
import type { Drawing } from "./places";
import { ink_of_card } from "./marks";

const W = 480, H = 270, GAP = 10;
const plain = (text: string) => text.replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`);

/** A card's pages by name, as small cards. */
function pages_of(card: Entry): string {
  const top = card.pages?.top ?? [];
  const cols = top.length > 8 ? 3 : 2, shown = top.slice(0, cols * 4);
  const [w, h] = [(W - GAP * (cols - 1)) / cols, 54];
  const over = (H - Math.ceil(shown.length / cols) * (h + GAP) + GAP) / 2, most = Math.floor((w - 26) / 7.6);
  return `<svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid meet" font-family="var(--mnd-font)">${shown.map(({ name }, i) => {
    const [x, y] = [i % cols * (w + GAP), over + Math.floor(i / cols) * (h + GAP)];
    return `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="3" fill="var(--mnd-raised)" stroke="var(--mnd-line)"/><rect x="${x}" y="${y}" width="3" height="${h}" fill="${ink_of_card({ colour: i % 8 + 1 })}"/>`
      + `<text x="${x + 14}" y="${y + h / 2 + 5}" font-size="14" font-weight="600" fill="var(--mnd-ink)">${plain(name.length > most ? `${name.slice(0, most - 1)}…` : name)}</text>`; }).join("")}</svg>`;
}

/** Where a card's pages link to, the line to each the wider the more do. */
function away_of(card: Entry): string {
  const to = card.pages?.away ?? [];
  const row = Math.min(44, H / Math.max(1, to.length)), top = (H - row * to.length) / 2;
  const box = (x: number, y: number, w: number, h: number, name: string, ink?: string) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="3" fill="var(--mnd-raised)" stroke="var(--mnd-line)"/>${ink ? `<rect x="${x}" y="${y}" width="3" height="${h}" fill="${ink}"/>` : ""}`
    + `<text x="${x + 13}" y="${y + h / 2 + 5}" font-size="14" font-weight="600" fill="var(--mnd-ink)">${plain(name.length > 24 ? `${name.slice(0, 23)}…` : name)}</text>`;
  const most = Math.max(...to.map((t) => t.count));
  return `<svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid meet" font-family="var(--mnd-font)">${to.map((t, i) => { const y = top + row * (i + .5);
    return `<path d="M150 ${H / 2}H190V${y}H252" fill="none" stroke="var(--mnd-stroke)" stroke-width="${1 + 2.5 * t.count / most}"/>${box(252, y - row / 2 + 4, 216, row - 8, t.name)}`; }).join("")}${box(12, H / 2 - 24, 138, 48, card.name, card.ink && ink_of_card(card.ink))}</svg>`;
}

/** `d` as SVG, its ids prefixed with `name`; "" for one that cannot be drawn so small. */
export function drawing(system: System, core: System, d: Drawing, name: string): string {
  const card = system.cards.find((c) => c.id === d.of);
  try {
    if (d.view === "away") return card?.pages?.away?.length ? away_of(card) : "";
    if (d.view === "pages" || d.view === "links") return card ? pages_of(card) : "";
    const deck = visual(core as never, d.view === "flow" ? { layout: "flow", inside: d.of } : d.view === "connections" ? { layout: "around", of: d.of } : { layout: "links", cards: core.cards.find((c) => c.id === d.of)!.kids });
    const slide = deck.slides[0]!;
    return whole(slide, name);
  } catch { return ""; }
}
