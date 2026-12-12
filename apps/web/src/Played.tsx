/** **A presentation played through mndmap** (design.md *Architecture*: mndflow lays out, mndmap
 *  plays): the tour's deck, laid out by views `deck_of` at the canvas's shape, in mndmap's
 *  `Player` where the canvas stands. mndflow holds the place and the pace; the player follows,
 *  and says where its own keys and picks moved it. */

import { useEffect, useState } from "react";
import { check, Player, type Deck } from "mndmap";
import "mndmap/style.css";
import { type Graph, type Id } from "@mnd/core";
import { deck_of } from "@mnd/views";
import "./played.css";


export type PlayedProps = {
  graph: Graph;
  /** The model and the name of its presentation being played. */
  model: Id;
  name: string;
  /** The stop, and how many of its steps are shown. */
  stop: number;
  shown: number;
  /** The canvas's shape and size (`WxH`), which the deck is laid out for. */
  aspect: number;
  room: string;
  /** Where the player moved itself. */
  onPlace: (stop: number, shown: number) => void;
};

/** The deck, laid out once per tour, graph and canvas; nothing until it is ready. */
function useDeck(graph: Graph, model: Id, name: string, aspect: number, room: string): Deck | null {
  const [deck, set_deck] = useState<{ key: string; deck: Deck } | null>(null);
  const key = `${model}|${name}|${aspect}|${room}`;
  useEffect(() => {
    let live = true;
    void deck_of(graph, model, name).then((d) => { if (live) set_deck({ key, deck: check(d) }); });
    return () => { live = false; };
  }, [graph, key]);
  return deck?.key === key ? deck.deck : null;
}

export function Played({ graph, model, name, stop, shown, aspect, room, onPlace }: PlayedProps) {
  const deck = useDeck(graph, model, name, aspect, room);
  if (!deck) return <div className="mnd-played" />;
  /** A stop come back out of shows every step: the player's step is its builds at most. */
  const step = Math.min(shown, deck.slides[stop]?.builds.length ?? 0);
  return (
    <div className="mnd-played">
      <Player deck={deck} slide={stop} step={step} playing={false} bar={false} view="full"
              onMove={(at) => onPlace(at.slide, at.step)} />
    </div>
  );
}
