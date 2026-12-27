/** The key to the open layer, in a corner of the canvas. */

import type { CSSProperties } from "react";
import { legend_of, type Row, type Scene } from "@mnd/views";
import { Icon, is_status, known, mark_icon, role_icon, STATUS_ICON } from "@mnd/theme";
import { face_attrs } from "@mnd/views";

/** Which right-hand corner it sits in. */
export type Corner = "top" | "bottom";

/** `full`: every section, as the reader asked, in its corner; else only the colours and statuses
 *  a colormap gives, always keyed, since neither stands without its name (docs/colormaps.md):
 *  one row in the canvas's foot band, clear of the crumbs and of the fitted drawing. */
export type LegendProps = { scene: Scene; at?: Corner; full?: boolean };

/** What the layer draws and what it means: its colormap's colours and statuses, named, where one
 *  gives them; its kinds; its tags' colours in a section of their own; then the marks the cards
 *  wear. Each is dropped where the layer has none, so a plain drawing shows nothing at all. */
export function Legend({ scene, at = "top", full = true }: LegendProps) {
  const all = legend_of(scene);
  const { colours, statuses } = all;
  const { kinds, tags, marks } = full ? all : { kinds: [], tags: [], marks: [] };
  const parts = [
    colours.length ? <ul key="colours">{colours.map((r) => <Tag key={r.key} row={r} />)}</ul>
      : null,
    statuses.length ? <ul key="statuses">{statuses.map((r) => <Stood key={r.key} row={r} />)}</ul>
      : null,
    kinds.length ? <ul key="kinds">{kinds.map((r) => <Kind key={r.key} row={r} />)}</ul> : null,
    tags.length ? <ul key="tags">{tags.map((r) => <Tag key={r.key} row={r} />)}</ul> : null,
    marks.length ? <ul key="marks">{marks.map((r) => <Stamp key={r.key} row={r} />)}</ul> : null,
  ].filter(Boolean);
  if (!parts.length) return null;

  return (
    <aside className={full ? `legend ${at}` : "legend row"} aria-label="legend">
      {parts.flatMap((p, i) => (i ? [<hr key={`hr${i}`} />, p] : [p]))}
    </aside>
  );
}

/** One tag: its solid dot in its colour, and its name. */
function Tag({ row }: { row: Row }) {
  return (
    <li title={`${row.count} on this layer`}>
      <span className="mark"><span className="mnd-fact-tag" data-family={row.tint?.["data-family"]}
                                   style={(row.tint?.style ?? {}) as CSSProperties} /></span>
      <span className="word">{row.word}</span>
    </li>
  );
}

/** One status: its icon, in ink, and its name. */
function Stood({ row }: { row: Row }) {
  const icon = is_status(row.status) ? STATUS_ICON[row.status] : null;
  return (
    <li title={`${row.count} on this layer`}>
      {icon ? <span className="mark status"><Icon name={icon} size={12} /></span> : null}
      <span className="word">{row.word}</span>
    </li>
  );
}

/** One kind: its icon in its own colour, and the word for it. **The icon carries the paint** —
 *  it is dressed as the card is, so a swatch beside it would only say the same thing twice. */
function Kind({ row }: { row: Row }) {
  const icon = row.look?.icon;
  const worn = icon && known(icon) ? icon : role_icon(row.role);
  return (
    <li title={`${row.count} on this layer`}>
      <span className="mark" {...(row.look ? face_attrs(row.look) : {})}>
        <Icon name={worn} size={12} />
      </span>
      <span className="word">{row.word}</span>
    </li>
  );
}

/** One system mark: the word a card stamps, with what it means as the tip rather than the row. */
function Stamp({ row }: { row: Row }) {
  const drawn = mark_icon(row.word);
  return (
    <li title={row.about ?? `${row.count} on this layer`}>
      <span className="mark stamp">{drawn ? <Icon name={drawn} size={12} /> : null}</span>
      <span className="word">{row.word}</span>
    </li>
  );
}
