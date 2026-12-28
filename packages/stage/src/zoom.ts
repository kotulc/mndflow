/** **The zoom the drawing's CSS reads** (`--zoom`), a step at a time while it moves and exact once
 *  it rests. Every block restyles when it changes, so a frame of zooming mostly only scales. */

import { useCallback, useEffect, useState } from "react";
import { useStore, useStoreApi } from "@xyflow/react";

/** How many steps to a doubling: each about 6%, too small to see a line or a word change at. */
const STEPS = 12;
/** How long the zoom is unmoved before it is at rest, in milliseconds. */
const REST = 120;

export function useZoom(): number {
  const store = useStoreApi();
  const step = useStore(useCallback((s) =>
    2 ** (Math.round(Math.log2(s.transform[2]) * STEPS) / STEPS), []));
  const [rest, set_rest] = useState<number | null>(null);
  useEffect(() => {
    let was = store.getState().transform[2];
    let wait = setTimeout(() => set_rest(was), REST);
    const stop = store.subscribe((s) => {
      if (s.transform[2] === was) return;
      was = s.transform[2];
      set_rest(null);
      clearTimeout(wait);
      wait = setTimeout(() => set_rest(was), REST);
    });
    return () => { clearTimeout(wait); stop(); };
  }, [store]);
  return rest ?? step;
}
