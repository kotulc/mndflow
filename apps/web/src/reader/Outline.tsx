/** What there is, at the left, in two parts that never trade places. Over them all is every system there is a drawing of, the
 *  same list the library has, so it stands still from place to place. Under it is what the one open is made of: its
 *  components, then what goes in, comes out and passes between them, which only opening another changes. */
import type { ReactNode } from "react";
import type { Entry } from "@mnd/cards";
import { Glyph, inked } from "./marks";
import { SIDES, type Side } from "./things";

export type OutlineProps = {
  /** The systems, and the one the reader is in; the first is the site's own where that is `own`. */
  systems: readonly Entry[]; own?: boolean; at?: string;
  /** What is listed of: a system, or a part with parts of its own, and what it has. */
  of?: Entry; parts: readonly Entry[]; things: readonly { card: Entry; side: Side }[];
  picked?: string | null;
  onEnter: (id: string) => void;
  onPick: (id: string) => void;
};

export function Outline({ systems, own, at, of, parts, things, picked, onEnter, onPick }: OutlineProps) {
  const row = (c: Entry, more?: ReactNode) => <li key={c.id}><button type="button" aria-current={c.id === at ? "true" : undefined} onClick={() => onEnter(c.id)}><span>{c.name}</span>{more}</button></li>;
  const list = (title: string, all: readonly Entry[]) => all.length > 0 && <section aria-label={title}><h3>{title}</h3><ul>{all.map((c) => row(c))}</ul></section>;
  // A click shows it in the drawing and a double click goes to it, as on the drawing itself
  const item = (c: Entry) => <li key={c.id}><button type="button" style={inked(c.ink)} title={c.description} aria-current={c.id === picked ? "true" : undefined} onClick={() => onPick(c.id)} onDoubleClick={() => onEnter(c.id)}>
    <Glyph icon={c.icon} /><span>{c.name}</span></button></li>;
  const group = (title: string, all: readonly Entry[]) => all.length > 0 && <section key={title} aria-label={title}><h3>{title}<small>{all.length}</small></h3><ul className="rd-items">{all.map(item)}</ul></section>;
  return <nav className="rd-outline" aria-label="Contents">
    {own ? <>{list("This site", systems.slice(0, 1))}{list("Linked sites", systems.slice(1))}</> : list("Systems", systems)}
    {(parts.length > 0 || things.length > 0) && <div className="rd-contents" key={of?.id ?? ""}>
      <h2>{of ? `In ${of.name}` : "In all"}</h2>
      {group("Components", parts)}
      {SIDES.map(([side, title]) => group(title, things.filter((t) => t.side === side).map((t) => t.card)))}
    </div>}
  </nav>;
}
