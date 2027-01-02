/** What a place is made of: a card for each site, page or section in it, with the blocks in that one drawn by how many there are of each
 *  kind, and under them the pages or sections inside it. A click tells of one, a double click goes inside. */
import { useEffect, useRef, type CSSProperties } from "react";
import { squared, type Entry } from "@mnd/cards";
import { KINDS, kinds_in, type Holds } from "./made";
import { Glyph, inked } from "./marks";
import { counted } from "./places";
import { opens } from "./pages";

/** `cards` are those shown, in reading order, and `all` those and what they hold; `kind` is the kind of block lit, which `onKind` changes. */
type Props = { cards: Entry[]; all: Entry[]; holds: ReadonlyMap<string, Holds>; name: string; kind?: string | undefined; look: (id: string) => string; onKind: (kind: string) => void; onPick: (id: string) => void; onEnter: (id: string) => void };

/** Words read in a minute. */
const PACE = 220;
/** The most parts a card lists, and the most kinds of block each is marked with. */
const PARTS = 5, MARKS = 4;
/** The room the blocks are drawn in, as tall as `h` where there are the most and never under `low`; what a box in it needs to say how
 *  many there are, and a letter of their name. */
const ROOM = { w: 240, h: 84, low: 26 };
const SAYS = { count: 54, letter: 7.2, h: 20 };

/** The blocks in a card, `share` of the most that one here has: a box for each kind, the larger the more there are, eased so that the
 *  few can be seen beside the many. */
function Blocks({ kinds, share, lit, onKind }: { kinds: [string, number][]; share: number; lit?: string | undefined; onKind: (kind: string) => void }) {
  const at = (n: number, of: number) => `${n / of * 100}%`;
  const h = Math.max(ROOM.low, Math.round(ROOM.h * Math.sqrt(share)));
  return <div className="rd-blocks" style={{ height: h }}>{squared(kinds.map((it) => ({ it, n: Math.sqrt(it[1]) })), { x: 0, y: 0, w: ROOM.w, h }).map(({ it: [k, n], box }) => {
    const { name, icon, ink } = KINDS[k]!;
    const counts = box.w >= SAYS.count && box.h >= SAYS.h;
    return <button key={k} type="button" aria-pressed={lit === k} title={`${name}, ${n}`} aria-label={`${name}, ${n}`} onClick={() => onKind(k)}
      style={{ ...inked(ink), left: at(box.x, ROOM.w), top: at(box.y, h), width: at(box.w, ROOM.w), height: at(box.h, h) }}>
      <span><Glyph icon={icon} />{counts && box.w >= SAYS.count + name.length * SAYS.letter && name}{counts && <b>{n}</b>}</span></button>; })}</div>;
}

/** A page or section in a card, with the kinds of block it has. */
function Part({ card, kinds, look, onPick, onEnter }: { card: Entry; kinds: [string, number][]; look: string; onPick: () => void; onEnter: () => void }) {
  return <li className={look}><button type="button" onClick={onPick} onDoubleClick={onEnter}><span>{card.name}</span>
    {kinds.slice(0, MARKS).map(([k, n]) => <i key={k} style={inked(KINDS[k]!.ink)} title={`${KINDS[k]!.name}, ${n}`}><Glyph icon={KINDS[k]!.icon} /></i>)}</button></li>;
}

export function MapView({ cards, all, holds, name, kind, look, onKind, onPick, onEnter }: Props) {
  const list = useRef<HTMLUListElement>(null);
  const by = new Map(all.map((c) => [c.id, c]));
  const held = (id: string) => kinds_in(holds.get(id));
  const count = (id: string) => held(id).reduce((sum, [, n]) => sum + n, 0);
  const most = Math.max(1, ...cards.map((c) => count(c.id)));
  const picked = cards.find((c) => look(c.id).includes("picked"))?.id;
  useEffect(() => { if (picked) list.current?.querySelector(".rd-tile.picked")?.scrollIntoView?.({ block: "nearest" }); }, [picked]);
  return <ul className="rd-map" aria-label={name} ref={list}>{cards.map((card) => {
    const parts = card.kids.flatMap((k) => by.get(k) ?? []);
    // Pages that are still to be read are told of by name
    const named = parts.length ? [] : card.pages?.top ?? [];
    const n = parts.length || named.length, left = n - (n > PARTS + 1 ? PARTS : n);
    const size = card.pages ? counted(card.pages.count, "page") : parts.length ? counted(parts.length, parts[0]!.is === "section" ? "section" : "page") : "";
    const length = card.size ? `${Math.max(1, Math.round(card.size / PACE))} min read` : "";
    const kinds = held(card.id);
    const own = look(card.id);
    // A card is as lit as what is lit in it
    const lit = own === "quiet" && parts.some((p) => look(p.id) !== "quiet") ? "" : own;
    const enter = () => (opens(card) ? onEnter : onPick)(card.id);
    return <li key={card.id} data-id={card.id} className={`rd-tile ${lit}`} style={inked(card.ink) as CSSProperties | undefined}>
      <button type="button" className="rd-tile-head" onClick={() => onPick(card.id)} onDoubleClick={enter} aria-label={[card.name, size].filter(Boolean).join(", ")}>
        <b><Glyph icon={card.icon} />{card.name}</b>
        {(size || length) && <small>{[size, length].filter(Boolean).join(" · ")}</small>}
        {card.description && <span className="rd-tile-said">{card.description}</span>}
      </button>
      {kinds.length > 0 && <Blocks kinds={kinds} share={count(card.id) / most} lit={kind} onKind={onKind} />}
      {n > 0 && <ul className="rd-parts">
        {parts.slice(0, n - left).map((p) => <Part key={p.id} card={p} kinds={held(p.id)} look={look(p.id)} onPick={() => onPick(p.id)} onEnter={() => onEnter(p.id)} />)}
        {named.slice(0, n - left).map((p) => <li key={p.name}><span>{p.name}</span></li>)}
        {left > 0 && <li className="more"><button type="button" onClick={enter}>{left} more</button></li>}
      </ul>}
    </li>; })}</ul>;
}
