/** The heads a run may draw, as SVG markers. */

import { HEAD_SHAPES } from "@mnd/glyphs";

/** How big a head draws, in stroke widths: a crow's foot nearly twice an arrow, so how many
 *  reads at a glance; its stroke kept as fine as a line's. */
const SIZE = 6;
const CROW = 11;

/** Where a head is referenced from. */
export function head_url(shape: string | undefined, id = "mnd"): string | undefined {
  return shape && shape !== "none" ? `url(#${id}-head-${shape})` : undefined;
}

export function Heads({ id = "mnd" }: { id?: string }) {
  return (
    <svg className="mnd-heads" aria-hidden="true">
      <defs>
        {HEAD_SHAPES.map((h) => (
          <marker key={h.name} id={`${id}-head-${h.name}`} viewBox="0 0 10 10"
                  refX="9" refY="5" markerWidth={h.crow ? CROW : SIZE}
                  markerHeight={h.crow ? CROW : SIZE} orient="auto-start-reverse">
            <path d={h.d} className={["mnd-head", h.open ? "open" : "", h.crow ? "crow" : ""]
              .filter(Boolean).join(" ")} />
          </marker>
        ))}
      </defs>
    </svg>
  );
}
