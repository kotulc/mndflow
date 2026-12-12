/** One icon, drawn from the set in `@mnd/glyphs`. */

import { GRID, paths, WEIGHT, type IconName } from "@mnd/glyphs";


/** One icon; `solid` fills instead of stroking. */
export function Icon({ name, size = 16, solid = false, className }: {
  name: IconName;
  size?: number;
  solid?: boolean;
  className?: string;
}) {
  return (
    <svg className={className ? `icon-svg ${className}` : "icon-svg"}
         width={size} height={size} viewBox={`0 0 ${GRID} ${GRID}`}
         fill={solid ? "currentColor" : "none"} stroke="currentColor"
         strokeWidth={solid ? 0 : WEIGHT} strokeLinecap="round" strokeLinejoin="round"
         aria-hidden="true" focusable="false">
      <path d={paths(name)} />
    </svg>
  );
}
