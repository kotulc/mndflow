/** **The wheel and the pinch, eased**: each turn moves a goal, and the drawing follows it a frame at a
 *  time under the pointer. A mouse's notch reads as one motion rather than a jump, and a
 *  trackpad's small steps are followed almost at once. Taken before React Flow sees it, which keeps
 *  the pinch of two fingers on a screen. */

import { useEffect } from "react";
import { useStoreApi } from "@xyflow/react";
import { still } from "./arrays";

/** How far one pixel, line or page of a wheel zooms, in doublings, and the most one event may. */
const RATE = [0.003, 0.06, 1] as const;
const MOST = 0.6;
/** A trackpad's pinch comes in small steps, as a wheel with Control held. */
const PINCH = 0.012;
/** How long the drawing takes to close most of the way on its goal, in milliseconds: a notch, and
 *  the small steps of a trackpad. A step this big or bigger is a notch. */
const EASE = { notch: 65, step: 22 };
const NOTCH = 50;
/** Near enough to the goal to land on it, in doublings. */
const NEAR = 0.002;

/** How far a wheel event zooms, in doublings. */
export function turned(e: { deltaY: number; deltaMode: number; ctrlKey: boolean }): number {
  const pinched = e.ctrlKey && e.deltaMode === 0 && Math.abs(e.deltaY) < NOTCH;
  const by = -e.deltaY * (pinched ? PINCH : RATE[e.deltaMode as 0 | 1 | 2] ?? RATE[0]);
  return Math.max(-MOST, Math.min(MOST, by));
}

/** Zooms the canvas by the wheel while `on`. `take` says whether the person may have the camera
 *  now, and gives it to them. */
export function useWheel(on: boolean, take: () => boolean) {
  const store = useStoreApi();
  useEffect(() => {
    const el = store.getState().domNode;
    if (!on || !el) return;
    let frame = 0;
    let goal = 0;
    let ease = EASE.step;
    let time = 0;
    let at = { x: 0, y: 0 };
    /** Where this left the camera: anywhere else, something moved it since, and this lets go. */
    let left: readonly number[] | null = null;
    const ours = () => {
      const now = store.getState().transform;
      return !!left && left.every((v, i) => Math.abs(v - now[i]!) < 1e-6);
    };
    const step = (now: number) => {
      frame = 0;
      const s = store.getState();
      if (!s.panZoom || !ours()) { left = null; return; }
      const [x, y, zoom] = s.transform;
      const gap = goal - Math.log2(zoom);
      const part = still() ? 1 : 1 - Math.exp(-Math.min(64, Math.max(1, now - time)) / ease);
      time = now;
      const done = Math.abs(gap) < NEAR || part === 1;
      const next = 2 ** (Math.log2(zoom) + (done ? gap : gap * part));
      const k = next / zoom;
      void s.panZoom.setViewportConstrained(
        { x: at.x - (at.x - x) * k, y: at.y - (at.y - y) * k, zoom: next },
        [[0, 0], [s.width, s.height]], s.translateExtent);
      left = done ? null : [...store.getState().transform];
      if (!done) frame = requestAnimationFrame(step);
    };
    const turn = (e: WheelEvent) => {
      if (e.target instanceof Element && e.target.closest(".nowheel")) return;
      e.preventDefault();
      e.stopPropagation();
      const by = turned(e);
      if (!by || !take()) return;
      const s = store.getState();
      const box = el.getBoundingClientRect();
      at = { x: e.clientX - box.left, y: e.clientY - box.top };
      if (!frame || !ours()) goal = Math.log2(s.transform[2]);
      goal = Math.max(Math.log2(s.minZoom), Math.min(Math.log2(s.maxZoom), goal + by));
      ease = Math.abs(e.deltaY) >= NOTCH || e.deltaMode ? EASE.notch : EASE.step;
      left = [...s.transform];
      if (!frame) { time = performance.now() - 16; frame = requestAnimationFrame(step); }
    };
    el.addEventListener("wheel", turn, { passive: false, capture: true });
    return () => { cancelAnimationFrame(frame); el.removeEventListener("wheel", turn, true); };
  }, [on, store, take]);
}
