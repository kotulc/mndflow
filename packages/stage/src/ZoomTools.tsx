/** The canvas's zoom buttons: in, out and the whole drawing, each eased. */

import { useCallback } from "react";
import { ControlButton, Controls, useReactFlow, useStore } from "@xyflow/react";
import { still } from "./arrays";

/** How long a press takes to zoom, in milliseconds. */
const PRESS = 180;

export function ZoomTools({ onFit }: { onFit: () => void }) {
  const flow = useReactFlow();
  const least = useStore(useCallback((s) => s.transform[2] <= s.minZoom * 1.001, []));
  const most = useStore(useCallback((s) => s.transform[2] >= s.maxZoom * 0.999, []));
  const duration = still() ? 0 : PRESS;
  return (
    <Controls showZoom={false} showFitView={false} showInteractive={false}>
      <ControlButton title="zoom in" aria-label="zoom in" disabled={most}
                     onClick={() => void flow.zoomIn({ duration })}>
        <Mark d="M8 3v10M3 8h10" />
      </ControlButton>
      <ControlButton title="zoom out" aria-label="zoom out" disabled={least}
                     onClick={() => void flow.zoomOut({ duration })}>
        <Mark d="M3 8h10" />
      </ControlButton>
      <ControlButton title="show the whole drawing" aria-label="show the whole drawing"
                     onClick={onFit}>
        <Mark d="M3 6V3h3M10 3h3v3M13 10v3h-3M6 13H3v-3" />
      </ControlButton>
    </Controls>
  );
}

const Mark = ({ d }: { d: string }) => <svg viewBox="0 0 16 16" aria-hidden><path d={d} /></svg>;
