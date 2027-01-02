/** What a place is made of, as a map: the sites, pages and sections in it, each as large as there is to read in it, and the kinds of block
 *  each has. A click tells of one, a double click
 *  goes inside. */
import { useMemo, type CSSProperties } from "react";
import type { Entry, System } from "@mnd/cards";
import { KINDS, kinds_in, type Holds } from "./made";
import { Glyph, inked } from "./marks";
import { counted } from "./places";
import { opens } from "./pages";
import { HEAD, type Tile } from "./tiles";

/** `at` is where the map stands, `tiles` what is on it. */
type Props = { at: CSSProperties; system: System; tiles: Tile[]; holds: ReadonlyMap<string, Holds>; name: string; look: (id: string) => string; onClear: () => void; onPick: (id: string) => void; onEnter: (id: string) => void };

/** How a tile's words are set: a line of its name and how wide a letter of it is about, then of the rest; a large tile's name is larger. */
const NAME = { small: { line: 19, letter: 7.9 }, large: { line: 24, letter: 9.4 } };
const LINE = 19, LETTER = 6.35, EDGE = 24, FOOT = 24, MARKS = 25;
/** What is in a tile, in columns this wide at least: a line for each title, the lines of its text, and the room over it. */
const LIST = { w: 230, name: 110, title: 20, text: 18, gap: 10, most: 4 };
/** Words read in a minute. */
const PACE = 220;

/** How many lines `text` takes, word by word, in a room `per` letters wide. */
function lines_of(text: string, per: number): number {
  let [n, at] = [1, 0];
  for (const word of text.split(/\s+/)) { if (at && at + 1 + word.length > per) { n++; at = word.length; } else if (!at && word.length > per) { n += Math.ceil(word.length / per) - 1; at = word.length % per; } else at += (at ? 1 : 0) + word.length; }
  return n;
}

/** A page's sections or a folder's pages, as `room` has place for them: all with as much of their text as fits evenly, else their
 *  titles, else the first of those and how many more. Nothing where not even two would show. */
export function listed(all: { title: string; body: string }[], w: number, room: number): { items: typeof all; cols: number; lines: number; cut?: true } | null {
  const { title, text, gap, most } = LIST;
  const wide = Math.max(1, Math.min(3, Math.floor(w / LIST.w)));
  if (!all.length || room < gap + title) return null;
  // As few columns as show them all, so that the text stands in its lines
  for (let cols = 1; cols <= wide; cols++) {
    const each = room / Math.ceil(all.length / cols) - gap - title;
    if (each >= text * (cols < wide ? 2 : 1) && all.some((s) => s.body)) return { items: all, cols, lines: Math.min(most, Math.floor(each / text)) };
  }
  const rows = Math.floor((room - gap) / (title + 4));
  const side = Math.max(1, Math.min(4, Math.floor(w / LIST.name)));
  for (let cols = 1; cols <= side; cols++) if (rows * cols >= all.length) return { items: all, cols, lines: 0 };
  // The last place says how many are left out
  const places = rows * side;
  return places < 2 ? null : { items: [...all.slice(0, places - 1), { title: `${all.length - places + 1} more`, body: "" }], cols: side, lines: 0, cut: true };
}

export function MapView({ at, system, tiles, holds, name, look, onClear, onPick, onEnter }: Props) {
  const by = useMemo(() => new Map(system.cards.map((c) => [c.id, c])), [system]);
  const draw = (t: Tile) => {
    const card: Entry = by.get(t.id)!;
    const n = card.kids.length || card.pages?.count;
    const paged = by.get(card.kids[0] ?? "")?.is === "section";
    const held = card.pages ? counted(card.pages.count, "page") : n ? counted(n, paged ? "section" : "page") : "";
    const kinds = t.open ? [] : kinds_in(holds.get(card.id));
    const told = held ? held : card.size ? `${Math.max(1, Math.round(card.size / PACE))} min read` : "";
    // What there is room for: its name, whole lines of what it is, what is in it, and how much there is to read
    const large = !t.open && t.w >= 260 && t.h >= 170;
    const set = large ? NAME.large : NAME.small;
    const left = t.h - 20 - lines_of(card.name, (t.w - EDGE) / set.letter) * set.line;
    const foot = !t.open && !!told && left >= FOOT && t.w >= 110;
    const marks = kinds.length > 0 && t.w >= 60 && left - (foot ? FOOT : 0) >= MARKS;
    const room = left - (foot ? FOOT : 0) - (marks ? MARKS : 0) - 3;
    const need = card.description ? lines_of(card.description, (t.w - EDGE) / LETTER) : 0;
    const lines = t.open || !need || t.w < 90 ? 0 : Math.min(need, 6, Math.floor(room / LINE));
    const within = card.kids.length ? card.kids.flatMap((k) => by.get(k) ?? []).map((k) => ({ title: k.name, body: k.description ?? "" }))
      : card.sections.length ? card.sections : (card.pages?.top ?? []).map((p) => ({ title: p.name, body: "" }));
    const list = t.open || t.w < 90 ? null : listed(within, t.w - EDGE, room - (lines > 0 ? lines * LINE + 3 : 0));
    return <li key={t.id} data-id={t.id} className={`rd-tile ${look(t.id)}${t.open ? " open" : opens(card) && !paged ? " deep" : ""}${large ? " large" : ""}`} style={{ ...inked(card.ink), left: t.x, top: t.y, width: t.w, height: t.h }}>
      <button type="button" onClick={(e) => { e.stopPropagation(); (t.open && e.nativeEvent.offsetY > HEAD || look(t.id).includes("picked") && e.detail < 2 ? onClear : () => onPick(t.id))(); }} onDoubleClick={() => (opens(card) ? onEnter : onPick)(t.id)}
        aria-label={[card.name, held].filter(Boolean).join(", ")}>
        <b className={left < LINE ? "one" : ""}>{t.open && <Glyph icon={card.icon} />}{card.name}</b>
        {lines > 0 && <span className="rd-tile-said" style={{ WebkitLineClamp: lines }}>{card.description}</span>}
        {list && <span className={`rd-tile-list${list.cut ? " cut" : ""}`} style={{ gridTemplateColumns: `repeat(${list.cols}, minmax(0, 1fr))` }}>{list.items.map((s, i) => <span key={i}><span>{s.title}</span>
          {list.lines > 0 && s.body && <span className="rd-tile-said" style={{ WebkitLineClamp: list.lines }}>{s.body}</span>}</span>)}</span>}
        {marks && <span className="rd-marks">{kinds.slice(0, Math.floor((t.w - EDGE + 4) / 26)).map(([k, v]) => <span key={k} className="rd-kind" style={inked(KINDS[k]!.ink)} title={`${KINDS[k]!.name}${v > 1 ? `, ${v}` : ""}`}><Glyph icon={KINDS[k]!.icon} /></span>)}</span>}
        {foot && <small>{told}</small>}
      </button>
      {t.open && <ul>{t.kids.map(draw)}</ul>}
    </li>;
  };
  return <ul className="rd-map" style={at} aria-label={name}>{tiles.map(draw)}</ul>;
}
