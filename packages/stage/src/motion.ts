/** **A presentation's motion, handed in by the host** (design.md *Architecture*: mndmap supplies
 *  the motion kit, mndflow its own stage): how each node and line looks at the step playing, and
 *  the line drawn in when lit. Nodes stand and the camera moves as in the editor (the user,
 *  2026-12-13). The stage draws its own scene either way; it imports no kit. */

import { createContext, useContext, type ComponentType } from "react";

/** One item's look: its class names, and whether it is lit by the step playing. */
export type Look = { className: string; now: boolean };

export type Motion = {
  /** Each node's and line's look, by the id the scene gives it. */
  looks: ReadonlyMap<string, Look>;
  /** The line drawn in over a lit one, its heads filling as it reaches them (`markerStart`,
   *  `markerEnd`: the line's own markers); `flow` when a datum travels it. */
  Lit: ComponentType<{ path: string; flow?: boolean; markerStart?: string; markerEnd?: string }>;
  flow?: boolean;
};

/** The motion playing, for the nodes and lines; null while nothing plays. */
export const MotionContext = createContext<Motion | null>(null);

/** The look an item wears while a presentation plays. */
export function useLook(id: string): Look | undefined {
  return useContext(MotionContext)?.looks.get(id);
}
