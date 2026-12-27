/** **What a line shows, from its laid length** (2026-11-15): decided from the drawing, never the
 *  zoom, so nothing on a line comes or goes as the camera moves; zoom only fades it (stage
 *  `flow.css` `--detail`). Hover and pick show the words on any line. */

/** Layout units a line needs: its anchors; its name, past the name's own extent along it; its
 *  ends' words. */
const NEED = { anchors: 24, name: 24, ends: 120 };

/** What a line `length` long shows, its name `name` as laid. */
export type Shows = { anchors: boolean; name: boolean; ends: boolean };

/** A name beside a level leg runs along it, so it needs its width; beside an upright leg it
 *  needs only its height (2026-12-21: upright lines lost their names). */
export function line_shows(length: number, name: { w: number; h: number; side: string }): Shows {
  const along = name.side === "above" || name.side === "below" ? name.w : name.h;
  return { anchors: length >= NEED.anchors, name: length >= along + NEED.name,
           ends: length >= NEED.ends };
}
