/** Scene → React Flow, and nothing else. */

import { useCallback, useMemo, useRef } from "react";
import {
  Background, BackgroundVariant, ConnectionLineType, NodeToolbar, Panel, Position,
  PanOnScrollMode, ReactFlow, ReactFlowProvider, SelectionMode, ViewportPortal, useReactFlow,
} from "@xyflow/react";
import type { Point, Spot } from "@mnd/core";
import { box_of, extent, lines_drawn, nearest_seat, routes_of, taken_on, ACROSS, DRAWN_BY, FRAME, UNIT,
         type BoxNode } from "@mnd/views";
import { NamingContext } from "@mnd/theme";
import { CellsContext, DRAGGED, NODE_TYPES } from "./nodes";
import { PickedContext, picked_by } from "./picked";
import { CardsContext, EDGE_TYPES, Heads, HopsContext, NamesContext,
         RunsContext } from "./Wire";
import type { Adjust, FlowViewProps, Gesture, Landing } from "./gestures";
import { BAND, MIN_ZOOM } from "./arrays";
import { useDrag } from "./drag";
import { useDraw } from "./draw";
import { Grips } from "./Grips";
import { kind_of, spread, LINES } from "./pointer";
import { paged, useCamera, useRoom, type Shot } from "./room";
import { Sweeping } from "./Sweeping";
import { useSync } from "./sync";
import { MotionContext } from "./motion";
import { useWheel } from "./wheel";
import { useZoom } from "./zoom";
import { ZoomTools } from "./ZoomTools";

export type { Adjust, FlowViewProps, Gesture, Landing };
export { DRAGGED };

function Canvas(props: FlowViewProps) {
  const { scene, picked = [], onGesture, onRelate, onSweep, onAdjust, onPick, onDrop,
          said, chrome = true, lattice = false, frame: framed = true,
          scroll: paging = false, focus = null, reach: wide = null, widest = null,
          most = null, onLand, motion = null } = props;
  const flow = useReactFlow();
  /** What a double-click's first click was on. The camera may fly off under the pointer between
   *  the two, so the second is about the first's target, not whatever has moved beneath it. */
  const first = useRef<{ on: string | null; target: EventTarget; x: number; y: number;
                         time: number } | null>(null);
  /** Whether a press is a double-click's second: told by where and when it lands, since the
   *  pane's click is a pointer event and counts nothing. */
  const repeats = (e: { timeStamp: number; clientX: number; clientY: number }) => {
    const was = first.current;
    return !!was && e.timeStamp - was.time < DOUBLE
      && Math.hypot(e.clientX - was.x, e.clientY - was.y) < NEAR;
  };
  /** Whether the press under way is one, so the pane's own reset leaves the pick alone. */
  const second = useRef(false);
  const { frame, seen } = useRoom(scene);
  const { nodes, edges, moved, rewired, chose, again } =
    useSync(scene, picked, frame, onPick, second);
  /** **Where the camera looks**: the host's shot, else the drawing whole — read down the page
   *  where scrolled — with the focus brought into sight. */
  const at_focus = focus ? scene.nodes.find((n) => n.id === focus) : undefined;
  const shot: Shot = props.shot ?? { box: null, reveal: at_focus ? box_of(at_focus) : null,
                                     ...(paging ? { page: { reach: wide, widest, most } } : {}) };
  const scroll = !!shot.page;
  const { cut, fresh, take, show_all } = useCamera(scene, shot, seen, onLand);
  const zoom = useZoom();
  useWheel(!scroll, take);
  /** **Zoom only zooms**: on a map, from the whole map fitted; never below the floor, as before
   *  the canvas is measured. */
  const whole = useMemo(() => {
    if (!scene.areas) return MIN_ZOOM;
    const e = extent(scene);
    return Math.max(MIN_ZOOM, Math.min(1, (seen.w - BAND * 2) / Math.max(1, e.w),
                                       (seen.h - BAND * 2) / Math.max(1, e.h)));
  }, [scene, seen]);

  /** Scrolled, the drawing reads from the top of its content to the bottom and no further — the

   *  same limits the camera keeps, at the same zoom, so a scroll and a followed focus agree. On a
   *  map, the map and the band round it at the widest zoom: zoomed back out, the camera is held
   *  to it, so the map settles centred wherever the zoom began. */
  const reach = useMemo((): [[number, number], [number, number]] | undefined => {
    if (scene.areas && !scroll) {
      const e = extent(scene);
      const air = BAND / whole;
      return [[e.x - air, e.y - air], [e.x + e.w + air, e.y + e.h + air]];
    }
    if (!shot.page) return undefined;
    const { page, zoom } = paged(scene, seen, shot.page);
    const air = Math.max(BAND / zoom, (seen.h / zoom - page.h) / 2);
    return [[-Infinity, page.y - air], [Infinity, page.y + page.h + air]];
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [scroll, scene, seen, JSON.stringify(shot.page), whole]);


  /** Where the pointer is on the drawing, unsnapped. */
  const at = useCallback((e: { clientX: number; clientY: number }): Point =>
    flow.screenToFlowPosition({ x: e.clientX, y: e.clientY }, { snapToGrid: false }),
    [flow]);
  const { drawing, swallow, pressed, moved_to, released } = useDraw(scene, at, onRelate, onSweep);
  const { landing, landing_on, dragging, stopped, changed } =
    useDrag(scene, frame, moved, onAdjust, again);

  /** Where the pointer is, in flow coordinates, whichever kind of pointer it is. */
  const pointer = useCallback((e: MouseEvent | TouchEvent): Point | undefined => {
    const p = "touches" in e ? e.changedTouches[0] : e;
    return p ? at(p) : undefined;
  }, [at]);

  const say = useCallback((on_now: string | null, e: React.MouseEvent,
                          button: "left" | "right", count: 1 | 2) => {
    /** The press that drew something is not also a click on what it began on. */
    if (swallow.current) return;
    /** A double-click's second click is not a pick of its own. */
    const was = first.current;
    const repeat = button === "left" && repeats(e);
    if (repeat && count === 1) return;
    if (button === "left" && count === 1) {
      first.current = { on: on_now, target: e.target, x: e.clientX, y: e.clientY,
                        time: e.timeStamp };
    }
    const held = repeat ? was : null;
    const on = held ? held.on : on_now;
    const target = held ? held.target : e.target;
    const kind = kind_of(scene, on, target);
    /** Which wall and how far along, for a border pointed at. */
    const box = kind === "frame" ? frame
      : kind === "box" || kind === "brim" ? scene.nodes.find((n) => n.id === on) : null;
    const seat = box ? nearest_seat("w" in box ? box : box_of(box as BoxNode), at(e),
                                    taken_on(scene, kind === "frame" ? FRAME : on ?? "")) : null;
    /** A cell gesture carries its grid and address. */
    const el_at = target instanceof Element
      ? target.closest(".mnd-grid-cell")?.getAttribute("data-at") : null;
    const spot = kind === "cell" && el_at && on
      ? { group: on, r: Number(el_at.split(",")[0]), c: Number(el_at.split(",")[1]) }
      : null;
    /** A line gesture carries its grid, which way the line runs and which it is. */
    const tab = kind === "line" && on && target instanceof Element ? target.closest(LINES) : null;
    /** A header is a cell too, so it carries its address beside its line. */
    const cell_at = tab?.getAttribute("data-at")?.split(",").map(Number);
    const line = tab ? { group: on, way: tab.getAttribute("data-way"),
                         i: Number(tab.getAttribute("data-i")),
                         ...(cell_at ? { r: cell_at[0], c: cell_at[1] } : {}) } : null;
    /** A chip's name belongs to the block it stands for; a tile in a chip carries its block. */
    const el = target instanceof Element ? target : null;
    const tile = el?.closest("[data-tile]")?.getAttribute("data-tile");
    const given = spot ?? line ?? (tile ? { tile } : null) ?? (seat
      ? { side: seat.side, at: seat.at, ...(kind === "brim" ? { owner: on } : {}) }
      : null);
    const chip = kind === "name" ? el?.closest("[data-cell]")?.getAttribute("data-cell") : null;
    onGesture?.({
      on: kind === "title" || kind === "frame" ? scene.layer : chip ?? on,
      kind, button, count, at: at(e), screen: { x: e.clientX, y: e.clientY },
      ...(given ? { given } : {}),
    });
  }, [onGesture, scene, at, frame]);

  /** A gesture said without a pointer, for controls like the open button. */
  const tell = useCallback((on: string, count: 1 | 2) => {
    const n = scene.nodes.find((x) => x.id === on);
    const b = n ? box_of(n) : { x: 0, y: 0, w: 0, h: 0 };
    const p = flow.flowToScreenPosition({ x: b.x, y: b.y });
    onGesture?.({ on, kind: kind_of(scene, on), button: "left", count,
                  at: { x: b.x, y: b.y }, screen: p });
  }, [scene, flow, onGesture]);

  /** The one card a toolbar would belong to. */
  const only = useMemo(() => {
    if (picked.length !== 1) return null;
    const n = scene.nodes.find((x) => x.id === picked[0]);
    /** Only a card that opens onto a view of its own offers to: a note has no inside, and nor
     *  has a leaf, linked or not — a link is followed by double-click, not opened. */
    const opens = n?.data.opens;
    return n && opens && !n.data.on && n.selectable !== false && n.type !== "note" ? n.id : null;
  }, [picked, scene]);

  /** Every line routed round the cards where they stand — mid-drag too — in the room as hung. */
  const runs = useMemo(() => routes_of({ ...scene, nodes, ...(frame ? { frame } : {}) }),
                       [scene, nodes, frame]);

  /** **Nothing is cut through**: the frame, as drawn, holds every line routed inside it — grown
   *  past a line turned back over its top — where no line ends on its walls, so no port moves.
   *  A line to what is across the frame runs out of it by design, and never grows it. */
  const held = useMemo(() => {
    const at = nodes.findIndex((n) => n.id === FRAME);
    /** A line ending on the frame or one of its own ports pins the walls where they are. */
    const wall = new Set([FRAME, ...(scene.frame?.ports ?? []).map((p) => p.id)]);
    const walled = scene.edges.some((e) => wall.has(e.source) || wall.has(e.target));
    if (at < 0 || walled || !runs.size) return nodes;
    const b = box_of(nodes[at]!);
    const pts = [...runs].filter(([id]) => !id.startsWith(ACROSS)).flatMap(([, run]) => run);
    const [x0, y0] = [Math.min(b.x, ...pts.map((q) => q.x - UNIT)), Math.min(b.y, ...pts.map((q) => q.y - UNIT))];
    const [x1, y1] = [Math.max(b.x + b.w, ...pts.map((q) => q.x + UNIT)),
                      Math.max(b.y + b.h, ...pts.map((q) => q.y + UNIT))];
    if (x0 === b.x && y0 === b.y && x1 === b.x + b.w && y1 === b.y + b.h) return nodes;
    const grown = { ...nodes[at]!, position: { x: x0, y: y0 }, width: x1 - x0, height: y1 - y0 };
    return nodes.map((n, i) => (i === at ? grown : n));
  }, [nodes, runs, scene.edges]);

  /** Every card as it stands, which the lines' names keep clear of. */
  const cards = useMemo(() => nodes.filter((n) => n.type === "card" || n.type === "note")
    .map(box_of), [nodes]);

  /** **Every line's name placed together**, in order, each clear of the cards and the names
   *  before it (views `lines_drawn`), so no two names cover each other. */
  const drawn = useMemo(() => lines_drawn({ ...scene, nodes: held }, runs, cards),
                        [scene, held, runs, cards]);
  const names = useMemo(() => new Map(drawn.flatMap((l) => (l.name ? [[l.id, l.name] as const]
    : []))), [drawn]);
  /** Where each line hops the lines it crosses, from the same geometry. */
  const hops = useMemo(() => new Map(drawn.map((l) => [l.id, l.hops] as const)), [drawn]);

  /** **While a presentation plays**: each node and line in its look, where the editor draws
   *  it (the user, 2026-12-13: tours move as the editor does). */
  const shown = useMemo(() => (motion ? held.map((n) => {
    const look = motion.looks.get(n.id)?.className;
    return look ? { ...n, className: [n.className, look].filter(Boolean).join(" ") } : n;
  }) : held), [held, motion]);
  const lines = useMemo(() => (motion ? edges.map((e) => {
    const look = motion.looks.get(e.id)?.className;
    return look ? { ...e, className: [e.className, look].filter(Boolean).join(" ") } : e;
  }) : edges), [edges, motion]);

  /** What lights as picked: the host's pick, read by every node and line. */
  const lit = useMemo(() => picked_by(picked, props.stands_for), [picked, props.stands_for]);

  return (
    <PickedContext.Provider value={lit}>
    <RunsContext.Provider value={runs}>
    <CardsContext.Provider value={cards}>
    <NamesContext.Provider value={names}>
    <HopsContext.Provider value={hops}>
    <MotionContext.Provider value={motion}>
    <ReactFlow
      className={["mnd-flow", framed ? "" : "frameless", scene.areas ? "map" : "",
                  cut ? "cut" : "", cut || fresh ? "fresh" : "",
                  motion ? "mm-motion" : ""].filter(Boolean).join(" ")}
      style={{ "--zoom": String(zoom) } as React.CSSProperties}
      nodes={shown}
      edges={lines}
      nodeTypes={NODE_TYPES}
      edgeTypes={EDGE_TYPES}
      connectionLineType={ConnectionLineType.Step}
      onNodesChange={changed}
      onEdgesChange={rewired}
      onSelectionChange={chose}
      /** A map picks by its own clicks (a chip, a box, a tile in a chip), never React Flow's. */
      elementsSelectable={!scene.areas}
      /** **The camera fits every view**, a room or a page. React Flow's own first fit is left
          off: switched on by the first room after a page, it would land late and fit the cards
          rather than the room. */
      /** One floor for every view: a scrolled page holds its own zoom, and a floor that changed
          with the view would clamp the next view's first fit. */
      minZoom={whole}
      maxZoom={scene.areas ? MAP_ZOOM : 4}
      onPointerDown={(e) => { second.current = e.button === 0 && repeats(e); pressed(e); }}
      onPointerMove={moved_to}
      onPointerUp={released}
      onDragOver={(e) => { e.preventDefault(); e.dataTransfer.dropEffect = "move"; }}
      onDrop={(e) => {
        const id = e.dataTransfer.getData(DRAGGED);
        if (!id) return;
        e.preventDefault();
        const spot = at(e);
        const land = landing_on(id, spot, spot);
        const line = e.target instanceof Element
          ? e.target.closest(".react-flow__edge")?.getAttribute("data-id") ?? null : null;
        onDrop?.(id, spot, { over: land.over?.id ?? null, into: land.into?.id ?? null, line,
                             ...(land.cell ? { cell: land.cell } : {}) });
      }}
      proOptions={{ hideAttribution: true }}
      /** Depth is the notation's, not the selection's. */
      elevateNodesOnSelect={false}
      elevateEdgesOnSelect={false}
      /** Left works what is there, right draws; the middle button pans. **A map is only read**, so
          there the left button pans too: it has nothing to sweep up. */
      panOnDrag={scene.areas ? PAN_MAP : PAN}
      selectionOnDrag={!scene.areas}
      /** Shift does not start the library's selection. */
      selectionKeyCode={null}
      selectionMode={SelectionMode.Full}
      multiSelectionKeyCode={["Meta", "Control"]}
      /** Under five pixels a drag is a click. */
      nodeDragThreshold={5}
      /** The shell owns the keys, not the focused node. */
      nodesFocusable={false}
      edgesFocusable={false}
      /** Deleting is the app's. */
      deleteKeyCode={null}
      zoomOnDoubleClick={false}
      /** Scrolled, the wheel and the pinch move down the page; the zoom is the fit's.
          Else both zoom, eased (`wheel.ts`). */
      zoomOnScroll={false}
      zoomOnPinch={!scroll}
      panOnScroll={scroll}
      panOnScrollMode={PanOnScrollMode.Vertical}
      {...(reach ? { translateExtent: reach } : {})}
      /** Relationships are drawn with the right button, not the library's connections. */
      nodesConnectable={false}
      onNodeDrag={(e, node) => dragging(node, pointer(e))}
      onNodeDragStop={(e, node, dragged) => stopped(node, dragged, pointer(e))}
      onNodeClick={(e, n) => say(n.id, e, "left", 1)}
      onNodeDoubleClick={(e, n) => say(n.id, e, "left", 2)}
      onNodeContextMenu={(e, n) => { e.preventDefault(); say(n.id, e, "right", 1); }}
      /** A right-click on a swept selection is about the card under it. */
      onSelectionContextMenu={(e, ns) => {
        e.preventDefault();
        say(ns[0]?.id ?? null, e, "right", 1);
      }}
      /** A line a diagram drew is drawn to be read: a press on it is a press on the ground. */
      onEdgeClick={(e, edge) => say(edge.id.startsWith(DRAWN_BY) ? null : edge.id, e, "left", 1)}
      onEdgeContextMenu={(e, edge) => {
        e.preventDefault();
        say(edge.id.startsWith(DRAWN_BY) ? null : edge.id, e, "right", 1);
      }}
      onPaneClick={(e) => say(null, e as React.MouseEvent, "left", 1)}
      /** A relationship's name is outside every node and edge, so its right-click is caught here. */
      onContextMenu={(e: React.MouseEvent) => {
        const wire = (e.target as HTMLElement).closest<HTMLElement>(".mnd-wire-name");
        const on = wire?.dataset["edge"];
        if (!on || on.startsWith(DRAWN_BY)) return;
        e.preventDefault();
        say(on, e, "right", 1);
      }}
      onPaneContextMenu={(e) => {
        e.preventDefault();
        say(null, e as React.MouseEvent, "right", 1);
      }}
      onDoubleClick={(e: React.MouseEvent) => {
        /** Two clicks outside the room leave the layer. */
        const el = e.target as HTMLElement;
        /** Two clicks on a run or a node mean nothing here. */
        if (el.closest<HTMLElement>(".mnd-wire-name")) return;
        if (el.closest(".react-flow__node")) return;
        const p = at(e);
        const inside = frame && p.x >= frame.x && p.y >= frame.y
          && p.x <= frame.x + frame.w && p.y <= frame.y + frame.h;
        /** Unless the first click was on a card the camera has since flown off under the pointer. */
        if (inside && !first.current?.on) return;
        say(null, e, "left", 2);
      }}
    >
      {/* One strip, and everything the app says goes to it. */}
      {said ? <Panel position="top-center" className="strip">{said}</Panel> : null}
      {/* An open button on the one picked card. */}
      {chrome && only ? (
        <NodeToolbar nodeId={only} isVisible position={Position.Top} className="mnd-node-tools">
          <button type="button" title="open this layer" onClick={() => tell(only, 2)}>
            open
          </button>
        </NodeToolbar>
      ) : null}
      {/* Where the card being dragged would land. */}
      {landing ? (
        <ViewportPortal>
          <div className="mnd-landing" style={{
            position: "absolute", left: landing.x, top: landing.y,
            width: landing.w, height: landing.h, pointerEvents: "none" }} />
        </ViewportPortal>
      ) : null}
      {/* What the right button is drawing, while it is being drawn. */}
      {drawing ? (
        <ViewportPortal>
          <svg className="mnd-drawing"
               style={{ position: "absolute", overflow: "visible", left: 0, top: 0,
                        pointerEvents: "none" }}>
            {drawing.on ? (
              <line className="mnd-drawn" x1={drawing.from.x} y1={drawing.from.y}
                    x2={drawing.to.x} y2={drawing.to.y} />
            ) : <Sweeping at={spread(drawing.from, drawing.to)} />}
          </svg>
        </ViewportPortal>
      ) : null}
      {/* The ends of what is picked, and the berths near it. */}
      <Grips scene={scene} picked={picked} frame={frame} at={at}
             onAdjust={onAdjust} onGesture={onGesture} />
      {/* The heads every run draws from. */}
      <Heads />
      <Heads id="mnd-lit" />
      {chrome ? <Background variant={BackgroundVariant.Dots} gap={UNIT} size={1} /> : null}
      {/* The unit, ruled as squares from the layer's origin. */}
      {chrome && lattice ? (
        <Background id="cells" variant={BackgroundVariant.Lines}
                    gap={UNIT} offset={UNIT / 2}
                    lineWidth={1} className="mnd-lattice" />
      ) : null}
      {chrome && !scroll ? <ZoomTools onFit={show_all} /> : null}
    </ReactFlow>
    </MotionContext.Provider>
    </HopsContext.Provider>
    </NamesContext.Provider>
    </CardsContext.Provider>
    </RunsContext.Provider>
    </PickedContext.Provider>
  );
}

/** Each drawing gets its own React Flow provider and camera. */
export function FlowView({ naming = null, onNamed, ...props }: FlowViewProps) {
  /** The layer's own name is typed on the frame. */
  const typing = useMemo(() => ({
    id: naming === props.scene.layer ? FRAME : naming,
    done: (label: string | null) => onNamed?.(label),
  }), [naming, props.scene.layer, onNamed]);
  /** The same for the lattice: what is picked, and how to pick. */
  const { cells, onPickCells } = props;
  const picking = useMemo(() => ({
    picked: cells ?? EMPTY_CELLS,
    pick: (next: readonly Spot[]) => onPickCells?.(next),
  }), [cells, onPickCells]);
  return (
    <ReactFlowProvider>
      <NamingContext.Provider value={typing}>
        <CellsContext.Provider value={picking}>
          <Canvas {...props} />
        </CellsContext.Provider>
      </NamingContext.Provider>
    </ReactFlowProvider>
  );
}

/** The buttons that pan: one array each, so React Flow never sees a fresh one. */
const PAN = [1];
const PAN_MAP = [0, 1];

/** The most a map is magnified: enough for a chip to fill the view as it is entered. */
const MAP_ZOOM = 16;

/** How soon and how near a second click must land to be a double-click's. */
const DOUBLE = 500;
const NEAR = 6;

/** One empty list, so the context never sees a fresh array. */
const EMPTY_CELLS: readonly Spot[] = [];
