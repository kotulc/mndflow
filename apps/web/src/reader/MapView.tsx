/** A layer as a map: what holds what, and how much. A click tells of a card, a double click goes inside. */
import type { CSSProperties } from "react";
import type { Entry, System } from "@mnd/cards";
import { Glyph, inked, Mark } from "./marks";
import { opens } from "./pages";
import type { Tile } from "./tiles";

/** `at` is where the map stands, `tiles` what is on it. */
type Props = { at: CSSProperties; system: System; tiles: Tile[]; name: string; look: (id: string) => string; onPick: (id: string) => void; onEnter: (id: string) => void };

export function MapView({ at, system, tiles, name, look, onPick, onEnter }: Props) {
  const by = new Map(system.cards.map((c) => [c.id, c]));
  const says = (what: "type" | "description") => !system.show || system.show.includes(what);
  const draw = (t: Tile) => {
    const card: Entry = by.get(t.id)!;
    const small = t.h < 74 || t.w < 120;
    const n = card.kids.length || card.pages?.count;
    return <li key={t.id} className={`rd-tile ${look(t.id)}${t.open ? " open" : opens(card) ? " deep" : ""}${small ? " small" : ""}`} style={{ ...inked(card.ink), left: t.x, top: t.y, width: t.w, height: t.h }}>
      <button type="button" onClick={() => onPick(t.id)} onDoubleClick={() => (opens(card) ? onEnter : onPick)(t.id)}
        aria-label={[card.name, n && `${n} inside`].filter(Boolean).join(", ")}>
        <span className="rd-tile-head"><b>{card.name}</b>{t.w > 104 && <Glyph icon={card.icon} />}</span>
        {!t.open && !small && says("type") && <Mark card={card} show={system.show} />}
        {!t.open && !small && says("description") && card.description && <span className="rd-tile-said" style={{ WebkitLineClamp: Math.max(1, Math.floor((t.h - 72) / 19)) }}>{t.h > 92 && card.description}</span>}
        {!t.open && !!n && !small && <small>{n} inside</small>}
      </button>
      {t.open && <ul>{t.kids.map(draw)}</ul>}
    </li>;
  };
  return <ul className="rd-map" style={at} aria-label={name}>{tiles.map(draw)}</ul>;
}
