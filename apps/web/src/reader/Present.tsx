/** A presentation over the drawing, by MndMap (`deck.ts` reads it). */
import { useEffect, useState } from "react";
import { Player, type Deck } from "mndmap";
import type { System } from "@mnd/cards";
import { deck_from } from "./deck";
import "mndmap/style.css";

/** `of`: the system to walk through. */
export default function Present({ of, title, onClose }: { of: System; title: string; onClose: () => void }) {
  const [deck, set_deck] = useState<Deck | string | null>(null);
  useEffect(() => {
    let live = true;
    deck_from(of).then((got) => { if (live) set_deck(got); }, (e: unknown) => { if (live) set_deck(e instanceof Error ? e.message : String(e)); });
    return () => { live = false; };
  }, [of]);
  return <div className="rd-present" role="dialog" aria-modal aria-label={`${title}, presented`} onKeyDown={(e) => { e.stopPropagation(); if (typeof deck === "string" && e.key === "Escape") onClose(); }}>
    {typeof deck === "string" ? <p role="alert">{deck} <button type="button" onClick={onClose}>Back</button></p> : deck && <Player deck={deck} focus onLeave={onClose} />}
  </div>;
}
