/** **The header cards, chips and boxes share** (docs/design/card.md, chip.md), in the suite's
 *  anatomy (`mndmap/theme.css`): a head row — the kind's icon on the left, the name, its status's
 *  icon in ink, its kind word (and a definition's badge) on the right — over a facts line (▶ presentations · counts · seats ·
 *  tags) whose items drop whole, last first, where the width runs out. Worked out before it is
 *  drawn (views `facts.ts`); a header only draws it. */

import type { CSSProperties, ReactNode } from "react";
import type { FactsData } from "./facts";
import { is_status, known, role_icon, STATUS_ICON } from "@mnd/glyphs";
import { Icon } from "./icons";
import { Swatch, type SwatchAttrs } from "./swatch";

export type HeaderProps = {
  /** The name as drawn: plain text, or the canvas's, which renames in place. */
  name: ReactNode;
  /** Its kind's word, first on the meta line; `hued` in its colour (a diagram's). */
  kind?: string;
  hued?: boolean;
  /** Where it stands (`@mnd/glyphs` `STATUS_ICON`), and its legend row's name, its title. */
  status?: { is: string; name: string };
  /** A definition, or a stand-in for one: badged on the meta line. */
  defines?: boolean;
  facts?: FactsData;
  /** The icon: its own, else its role's; lit where it holds parts. A relation definition wears
   *  its `swatch` instead. */
  role?: string;
  icon?: string;
  holds?: boolean;
  swatch?: SwatchAttrs;
};

export function Header({ name, kind, hued, status, defines, facts, role, icon, holds,
                         swatch }: HeaderProps) {
  const stood = status && is_status(status.is) ? STATUS_ICON[status.is] : null;
  const worn = icon && known(icon) ? icon : role_icon(role);
  const seats = facts?.seats;
  return (
    <div className="mnd-head">
      <div className="mnd-card-head">
        {role || swatch ? (
          <span className="mnd-card-icon" data-role={role} {...(holds ? { "data-holds": "" } : {})}>
            {swatch ? <Swatch {...swatch} /> : <Icon name={worn} size={24} />}
          </span>
        ) : null}
        <span className="mnd-card-title">{name}</span>
        {/* **What drops as the row narrows** (face.css): the kind word whole first, then the
            status, and only then is the name cut. */}
        {stood ? (
          <span className="mnd-card-status" title={status!.name} aria-label={status!.name}>
            <Icon name={stood} size={14} />
          </span>
        ) : null}
        {kind || defines ? (
          <span className={hued ? "mnd-card-meta hued" : "mnd-card-meta"}>
            {kind}{defines ? <span className="mnd-badge">definition</span> : null}
          </span>
        ) : null}
      </div>
      <div className="mnd-card-facts">
        {/* **Its ▶ plays** (2026-11-21): the first presentation, the chip entered first; the
            host answers it by `data-play` (stage `Stage.tsx`, tray `Overview.tsx`). */}
        {facts?.plays ? (
          <button type="button" className="mnd-fact-plays" data-play="0"
                  title={facts.plays === 1 ? "play its presentation"
                    : `play its first of ${facts.plays} presentations`}>
            <Icon name="play" size={10} solid />{facts.plays > 1 ? facts.plays : null}
          </button>
        ) : null}
        {facts?.counts.map((f) => <span key={f.word}>{f.n} {f.word}</span>)}
        {seats?.in ? <span className="mnd-fact-seat in">{seats.in} in</span> : null}
        {seats?.out ? <span className="mnd-fact-seat out">{seats.out} out</span> : null}
        {facts?.tags.map((t) => (
          <span key={t.id} className="mnd-fact-tag" data-family={t.tint["data-family"]}
                style={(t.tint.style ?? {}) as CSSProperties}>{t.label}</span>
        ))}
      </div>
    </div>
  );
}
