/** **A tour opened as a deck** (the user, 2026-12-13): mndmap's focused, chart-deck reading of a
 *  presentation, full screen over the editor, which stays where it was underneath. Laid out by
 *  views `deck_of`; closed by its ✕, there while it is laid out and when it cannot be, Escape too
 *  until the player opens (the player's own Escape goes up a level). Its keys stay its own: none
 *  reach the editor. */

import { useEffect, useState } from "react";
import { check, Player, type Deck } from "mndmap";
import "mndmap/style.css";
import type { Graph, Id } from "@mnd/core";
import { deck_of } from "@mnd/views";


/** The presentation opened: its model, its name, and the stop it opens at (from 0). */
export type Opened = { model: Id; name: string; stop: number };

export function DeckOverlay({ graph, open, onClose }: {
  graph: Graph; open: Opened; onClose: () => void }) {
  const [deck, set_deck] = useState<Deck | null>(null);
  const [failed, set_failed] = useState<string | null>(null);
  useEffect(() => {
    let live = true;
    deck_of(graph, open.model, open.name).then((d) => { if (live) set_deck(check(d)); })
      .catch((e: unknown) => { if (live) set_failed(e instanceof Error ? e.message : String(e)); });
    return () => { live = false; };
  }, [graph, open.model, open.name]);

  const close = <button type="button" title="back to the editor" onClick={onClose}>✕</button>;
  return (
    <div className="deck-overlay" onKeyDown={(e) => {
      e.stopPropagation();
      if (!deck && e.key === "Escape") onClose();
    }}>
      {deck ? <Player deck={deck} start={open.stop + 1} focus tools={close} />
        : <div className="deck-wait" role="status">{failed ?? "laying out…"}{close}</div>}
    </div>
  );
}
