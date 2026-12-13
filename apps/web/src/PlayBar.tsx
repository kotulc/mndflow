/** **The bar under the stage while a presentation plays** (the user, 2026-12-12): mndmap's
 *  caption — the stop's title, the step's line, its step dots — with the tray's controls in its
 *  steps row: play or pause, the place, into and out, the pace, and the way out. */

import { Caption } from "mndmap";
import { Bar, type Playing } from "@mnd/tray";


/** The caption for the stop `p` plays, its controls beside the dots. */
export function PlayBar({ p }: { p: Playing }) {
  const shown = Math.min(p.shown, p.steps.length);
  const text = shown ? p.steps[shown - 1]! : p.summary;
  return (
    <div className={p.paused ? "mm-motion play-bar paused" : "mm-motion play-bar"}>
      <Caption title={p.title} text={text} slide={p.stop} slides={p.stops.length}
               step={shown} steps={p.steps.length + 1}
               onBack={p.onPrev} onNext={p.onNext}>
        {p.paused ? <span className="play-state">paused</span> : null}
        <Bar p={p} featured={[]} />
      </Caption>
    </div>
  );
}
