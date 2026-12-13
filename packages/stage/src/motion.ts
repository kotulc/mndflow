/** **A presentation's motion, handed in by the host** (design.md *Architecture*: mndmap supplies
 *  the motion kit, mndflow its own stage): how each node and line looks at the step playing, where
 *  moving nodes stand now, the line drawn in when lit, and what runs inside the canvas (the
 *  camera). The stage draws its own scene either way; it imports no kit. */

import { createContext, useContext, type ComponentType, type ReactNode } from "react";
import type { Rect } from "./room";

/** One item's look: its class names, and whether it is lit by the step playing. */
export type Look = { className: string; now: boolean };

export type Motion = {
  /** Each node's and line's look, by the id the scene gives it. */
  looks: ReadonlyMap<string, Look>;
  /** Where nodes stand mid-move, by id; the scene's own place otherwise. */
  at?: ReadonlyMap<string, Rect>;
  /** The line drawn in over a lit one; `flow` when a datum travels it. */
  Lit: ComponentType<{ path: string; flow?: boolean }>;
  flow?: boolean;
  /** Rendered inside the canvas, where the host's camera reads the view. */
  inside?: ReactNode;
};

/** The motion playing, for the nodes and lines; null while nothing plays. */
export const MotionContext = createContext<Motion | null>(null);

/** The look an item wears while a presentation plays. */
export function useLook(id: string): Look | undefined {
  return useContext(MotionContext)?.looks.get(id);
}
