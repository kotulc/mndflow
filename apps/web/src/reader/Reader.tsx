/** **The reader**: a system of cards as a diagram to explore (`?system=<its system.json>`). It opens on the
 *  whole system; a click tells of a card and lights what it works with, a double click goes inside. Nothing
 *  here edits: `&edit` opens the same system in the editor. Where the reader is, is in the address. */
import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties, type MouseEvent } from "react";
import { BaseEdge, EdgeLabelRenderer, Handle, Position, ReactFlow, ReactFlowProvider, useReactFlow,
         type Edge, type EdgeProps, type Node, type NodeProps } from "@xyflow/react";
import { Crumbs } from "@mnd/theme";
import { flow_of, front, is_of, layer, type End, type Entry, type Ink, type Line, type System } from "@mnd/cards";
import { useHostBar, useHostFind, useHostTheme } from "../host";
import { MapView } from "./MapView";
import { Glyph, inked, Mark, Present, tag_ink, web } from "./marks";
import { cards_of, opens, usePages } from "./pages";
import { Overview, Panel } from "./Panel";
import { path, place, shows, WITHIN, type ELK, type Placed, type Point } from "./place";
import { tiles } from "./tiles";
import "@xyflow/react/dist/style.css";
import "./reader.css";

type CardNode = Node<{ card: Entry; show: System["show"]; kids: Entry[]; near: boolean; look: string; inks: CSSProperties[]; onPick: (id: string) => void; onEnter: (id: string) => void }, "card">;
type FrameNode = Node<{ card: Entry; look: string }, "frame">;
type EndNode = Node<{ end: End; look: string }, "end">;
type LineEdge = Edge<{ line: Line; points: Point[]; name?: { x: number; y: number; w: number; text: string }; look: string }, "line">;

/** A card shown here is lit, quiet (out of the light) or neither. */
const lookOf = (lit: Set<string> | null, id: string, picked: string | null) => id === picked ? "picked" : !lit ? "" : lit.has(id) ? "lit" : "quiet";

export function Card({ data: { card, show, kids, near, look, inks, onPick, onEnter } }: NodeProps<CardNode>) {
  const held = shows(show, "parts") ? kids : [];
  // One more than fit, and the last place says how many are left
  const drawn = held.length > WITHIN ? held.slice(0, WITHIN - 1) : held;
  const pages = shows(show, "parts") ? card.pages : undefined;
  const alone = (go: () => void) => (e: MouseEvent) => { e.stopPropagation(); go(); };
  return (
    <div className={`rd-card ${look}${near ? " near" : ""}${card.outside ? " outside" : ""}${edge_of(card)}`} style={inked(card.ink)}>
      <Handle type="target" position={Position.Left} isConnectable={false} />
      <div className="rd-head"><div><b>{card.name}</b><Mark card={card} show={show} /></div><Glyph icon={card.icon} /></div>
      {card.description && shows(show, "description") && <p>{card.description}</p>}
      {card.tags.length > 0 && shows(show, "tags") && <div className="rd-tags">{card.tags.slice(0, 3).map((t, i) => <span key={t} style={inks[i]}>{t}</span>)}</div>}
      {held.length > 0 && <div className="rd-within">
        {drawn.map((k) => <button key={k.id} type="button" className="nodrag" style={inked(k.ink)} title={k.description ?? k.name} onClick={alone(() => onPick(k.id))}><Glyph icon={k.icon} /><span>{k.name}</span></button>)}
        {held.length > drawn.length && <button type="button" className="nodrag" onClick={alone(() => onEnter(card.id))}>{held.length - drawn.length} more</button>}
      </div>}
      {(held.length > 0 || pages || card.deck) && <div className="rd-foot">
        {(held.length > 0 || pages) && <button type="button" className="rd-in nodrag" onClick={alone(() => onEnter(card.id))}>{[held.length && `${held.length} inside`, pages && counted(pages.count)].filter(Boolean).join(", ")}<Glyph icon="to_right" /></button>}
        <Present card={card} />
      </div>}
      <Handle type="source" position={Position.Right} isConnectable={false} />
    </div>
  );
}

/** The one mark a card's edge has: it opens (`deep`), or it is a presentation and no more (`deck`). */
const edge_of = (card: Entry) => opens(card) ? " deep" : web(card.deck) ? " deck" : "";
const counted = (n: number) => `${n} page${n === 1 ? "" : "s"}`;

/** Round the cards of a layer, the card that holds them. */
function Frame({ data: { card, look } }: NodeProps<FrameNode>) {
  return <div className={`rd-frame ${look}`} style={inked(card.ink)}><Glyph icon={card.icon} /><b>{card.name}</b><Present card={card} /></div>;
}

/** What goes into a flow, or comes out of it. */
function Ending({ data: { end, look } }: NodeProps<EndNode>) {
  return <div className={`rd-end ${look}`}>
    <Handle type="target" position={Position.Left} isConnectable={false} />{end.name}<Handle type="source" position={Position.Right} isConnectable={false} /></div>;
}

/** A coloured line's head is a marker of its own: a marker cannot take its line's colour in every browser. */
const ink_name = (ink: Ink) => "hue" in ink ? `h${ink.hue}` : `c${ink.colour}`;

function Wire({ id, data }: EdgeProps<LineEdge>) {
  const { points, line, name, look } = data!;
  return <>
    <BaseEdge id={id} path={path(points)} className={`rd-line ${line.kind} ${look}`} style={inked(line.ink)} markerEnd={`url(#rd-${line.ink ? ink_name(line.ink) : look === "lit" ? "lit" : "head"})`} />
    {name && <EdgeLabelRenderer><span className={`rd-name ${look}`} style={{ transform: `translate(${name.x}px, ${name.y}px)`, width: name.w }}>{name.text}</span></EdgeLabelRenderer>}
  </>;
}
const NODES = { card: Card, frame: Frame, end: Ending };
const EDGES = { line: Wire };

/** How a layer may be shown: how work moves through its cards, how they relate, or what holds what; the pages beside
 *  its cards are a map of their own, so that a drawing is of cards alone. Pages with no card among them are that map, or the
 *  links between them. */
type View = "flow" | "relations" | "map" | "pages" | "links";
const VIEWS: Record<View, [string, string]> = { flow: ["Flow", "What goes in, what each passes on, and what comes out"], relations: ["Relations", "How the cards relate"],
  map: ["Map", "What holds what"], pages: ["Pages", "The pages it holds, the larger the more there is to read"], links: ["Links", "Which page links to which"] };

/** The room over a map for its controls, and under it for the legend. */
const TOP = 44;
/** The width under which the views stand on a row of their own, under the crumbs, and that row's height. */
const SLIM = 620;
const ROW = 40;
/** From here on the panel is always there: mndsite's sidebar is, from the same width. */
const WIDE_ENOUGH = "(min-width: 1280px)";

/** The cards whose words hold `said`, those named so first. */
function found(system: System, said: string): Entry[] {
  if (!said) return [];
  const named = (c: Entry) => c.name.toLowerCase().includes(said);
  return system.cards.filter((c) => named(c) || [c.type, c.description, c.purpose, ...c.tags, ...c.inputs, ...c.outputs, ...c.maintains].join(" ").toLowerCase().includes(said))
    .sort((a, b) => Number(named(b)) - Number(named(a)));
}

/** Where the reader is, as the address says it: `#mndfeed` is a card picked, `#mndfeed/` its inside, and `#*` all there
 *  is, where it opens inside one card of many (`home`). */
const ALL = "*";
function spot_of(system: System, said: string, root?: string): { inside?: string; picked: string | null } {
  if (!said && system.home && system.cards.some((c) => c.id === system.home && c.kids.length)) return { inside: system.home, picked: null };
  const card = system.cards.find((c) => c.id === said.replace(/\/$/, ""));
  if (!card) return { picked: null };
  const [inside, picked] = said.endsWith("/") && opens(card) ? [card.id, null] : [card.parent, card.id];
  // The card that holds all the rest is where it opens
  return { ...(inside && inside !== root && { inside }), picked };
}

const hash_of = () => { try { return decodeURIComponent(location.hash.slice(1)); } catch { return ""; } };

/** `editor`: whether this page also holds the editor to open a copy in; `home`: the system's own address. */
export function Reader(props: { system: System; elk: ELK; editor?: boolean; home?: string }) {
  return <ReactFlowProvider><Canvas {...props} /></ReactFlowProvider>;
}

function useWide(): boolean {
  const [is, set] = useState(() => matchMedia(WIDE_ENOUGH).matches);
  useEffect(() => { const at = matchMedia(WIDE_ENOUGH); const see = () => set(at.matches); see(); at.addEventListener?.("change", see); return () => at.removeEventListener?.("change", see); }, []);
  return is;
}

function Canvas({ system: given, elk, editor: edits, home }: { system: System; elk: ELK; editor?: boolean; home?: string }) {
  const hosted = useHostTheme();
  // A site that holds this has the bar and the search already
  const held = parent !== window && hosted !== null;
  const [theme] = useState(() => localStorage.getItem("mnd.theme") ?? "dark");
  useEffect(() => { document.documentElement.dataset["theme"] = hosted ?? theme; }, [hosted, theme]);
  // A site may ask that the side panel stands open, where its pages have their sidebar
  const wide = useWide() && new URLSearchParams(location.search).get("panel") === "open";
  const { system, wants, lost } = usePages(given, home ?? location.href);
  const core = useMemo(() => cards_of(system), [system]);
  const by = useMemo(() => new Map(system.cards.map((c) => [c.id, c])), [system]);
  const root = useMemo(() => front(core.cards.length ? core : system), [core, system]);
  const [hash, set_hash] = useState(hash_of);
  const at = useMemo(() => spot_of(system, hash, root), [system, hash, root]);
  const [words, set_words] = useState("");
  const [tag, set_tag] = useState<string | null>(null);
  const [asked, set_asked] = useState(() => new URLSearchParams(location.search).get("view"));
  const [room, set_room] = useState({ w: 0, h: 0 });
  const [placed, set_placed] = useState<{ of: string; is: Placed } | null>(null);
  const box = useRef<HTMLDivElement>(null);
  const find = useRef<HTMLInputElement>(null);
  const flow = useReactFlow();

  useEffect(() => { const go = () => set_hash(hash_of()); addEventListener("popstate", go); return () => removeEventListener("popstate", go); }, []);
  const go = useCallback((hash: string) => {
    history.pushState(null, "", hash ? `#${hash}` : location.pathname + location.search);
    set_hash(hash_of());
  }, []);
  const enter = useCallback((id: string) => { set_tag(null); go(id === root ? "" : opens(by.get(id)) ? `${id}/` : id); }, [go, by, root]);

  const pick = useCallback((id: string) => { set_words(""); set_tag(null); go(id); }, [go]);

  const inside = at.inside ?? root;
  // The pages in the card shown, and those an address names before they are read
  useEffect(() => {
    wants(inside ?? "");
    const holder = !by.has(hash.replace(/\/$/, "")) && given.cards.filter((c) => hash.startsWith(`${c.id}.`)).sort((a, b) => b.id.length - a.id.length)[0];
    if (holder) wants(holder.id); else if (hash.startsWith(".")) wants("");
  });
  const flows = useMemo(() => flow_of(core, inside), [core, inside]);
  // With no card in it, a layer is a map of its pages
  const paged = !core.cards.some((c) => c.parent === inside);
  // A layer that nothing passes through is shown by its relations
  const pages = !paged && (!!(inside ? by.get(inside)!.pages : system.pages) || system.cards.some((c) => c.parent === inside && c.is));
  // A page picked is shown among the pages
  const view: View = paged ? asked === "links" ? "links" : "map" : pages && (asked === "pages" || at.picked && by.get(at.picked)?.is) ? "pages" : asked === "map" ? "map" : asked === "relations" || !flows ? "relations" : "flow";
  const relates = useMemo(() => layer(paged ? system : core, inside, { near: !!inside }), [paged, system, core, inside]);
  const seen = useMemo((): { cards: Entry[]; ends: End[]; lines: Line[] } => view !== "flow" ? { ...relates, ends: [] }
    // A line is in the color of the card that gives
    : { ...flows!, lines: flows!.lines.map((l) => { const ink = by.get(l.from)?.ink; return ink ? { ...l, ink } : l; }) }, [view, relates, flows, by]);
  const mapped = view === "map" || view === "pages";
  const key = `${view === "flow" ? "flow " : ""}${inside ?? ""} ${seen.cards.length}`;
  const [aspect, set_aspect] = useState(1.6);
  useEffect(() => {
    const watch = new ResizeObserver(([e]) => { const { width, height } = e!.contentRect; if (width && height) set_room({ w: Math.round(width), h: Math.round(height) });
      // By the room with the panel shut, so that opening it moves no card
      const whole = wide ? 0 : box.current!.parentElement!.clientWidth;
      if (width && height) set_aspect(Math.round((whole || width) / height * 5) / 5); });
    watch.observe(box.current!);
    return () => watch.disconnect();
  }, [wide]);
  useEffect(() => {
    if (mapped) return;
    let live = true;
    void place(elk, seen.cards, seen.lines, aspect, system.show, seen.ends).then((is) => { if (live) set_placed({ of: key, is }); });
    return () => { live = false; };
  }, [elk, seen, aspect, key, system, mapped]);

  const picked = at.picked && by.has(at.picked) ? at.picked : null;
  const slim = room.w > 0 && room.w < SLIM ? ROW : 0;
  // What stands over a drawing at its edges is kept clear of when it is shown whole
  const clear = useMemo(() => ({ top: `${62 + slim}px`, bottom: "56px", x: "24px" }) as const, [slim]);
  // A layer opens whole, never so large that one card fills it
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  useEffect(() => {
    if (placed?.of !== key) return;
    const fit = () => void flow.fitView({ padding: clear, maxZoom: 1.15, minZoom: .3, duration: 0 });
    const t = requestAnimationFrame(() => requestAnimationFrame(fit));
    return () => cancelAnimationFrame(t);
  }, [placed, key, flow, clear]);

  const near = useMemo(() => new Set(seen.cards.filter((c) => c.parent !== inside).map((c) => c.id)), [seen, inside]);
  // What the light is on: what is searched for, a tag's cards, or the picked card with what it works with
  const said = words.trim().toLowerCase();
  const hits = useMemo(() => found(system, said), [said, system]);
  // A row of the legend about a kind of line lights those lines, and what they join
  const relation = system.legend.find((r) => r.line && r.name === tag)?.line;
  const lit = useMemo(() => {
    if (said) return new Set(hits.map((c) => c.id));
    if (seen.ends.some((e) => e.id === tag)) return new Set([tag!, ...seen.lines.flatMap((l) => l.from === tag ? [l.to] : l.to === tag ? [l.from] : [])]);
    if (relation) return new Set(seen.lines.flatMap((l) => is_of(l, relation) ? [l.from, l.to] : []));
    if (tag) return new Set(system.cards.filter((c) => c.tags.some((t) => t === tag) || c.type === tag || c.status === tag).map((c) => c.id));
    if (!picked || picked === inside) return null;
    return new Set([picked, ...seen.lines.flatMap((l) => l.from === picked ? [l.to] : l.to === picked ? [l.from] : [])]);
  }, [said, hits, tag, relation, picked, inside, seen, system]);

  const shown = placed?.of === key ? placed.is : null;
  const framed = !!inside && !near.size;
  const nodes = useMemo((): (CardNode | FrameNode | EndNode)[] => !shown ? [] : [
    // The frame holds only this layer's own cards, so it is not drawn round any other
    ...(framed ? [{ id: ":frame", type: "frame" as const, position: { x: shown.frame.x, y: shown.frame.y }, width: shown.frame.w, height: shown.frame.h, zIndex: -1, draggable: false, ariaLabel: by.get(inside)!.name,
      data: { card: by.get(inside)!, look: picked === inside ? "picked" : "" } }] : []),
    ...seen.ends.flatMap((end) => { const b = shown.cards.get(end.id); return b ? [{ id: end.id, type: "end" as const, position: { x: b.x, y: b.y }, width: b.w, height: b.h, draggable: false, ariaLabel: end.name, data: { end, look: lookOf(lit, end.id, null) } }] : []; }),
    ...seen.cards.flatMap((card) => {
    const b = shown.cards.get(card.id);
    return b ? [{ id: card.id, type: "card" as const, position: { x: b.x, y: b.y }, width: b.w, height: b.h, draggable: false, ariaLabel: card.name,
      data: { card, show: system.show, kids: card.kids.map((k) => by.get(k)!).filter((k) => !k.is || !card.pages && paged), near: near.has(card.id), inks: card.tags.map((t) => tag_ink(system, t)), look: lookOf(lit, card.id, picked), onPick: pick, onEnter: enter } }] : [];
    })], [shown, seen, lit, picked, near, by, pick, enter, system, inside, framed, paged]);
  const edges = useMemo((): LineEdge[] => !shown ? [] : shown.lines.map(({ line, points, name }) => {
    const on = !said && tag && (line.from === tag || line.to === tag) ? true : relation && !said ? is_of(line, relation) : picked && !said && !tag ? line.from === picked || line.to === picked : lit ? lit.has(line.from) && lit.has(line.to) : false;
    return { id: `${line.from}>${line.to}`, source: line.from, target: line.to, type: "line" as const, focusable: false, data: { line, points, ...(name && { name }), look: on ? "lit" : lit ? "quiet" : "" } };
  }), [shown, lit, picked, said, tag, relation]);

  // A picked card is brought into sight, with what it works with where that leaves it large enough to read
  useEffect(() => {
    const b = picked && shown?.cards.get(picked);
    if (!b || !box.current || mapped) return;
    const now = flow.getViewport();
    const { width, height } = box.current.getBoundingClientRect();
    const duration = still ? 0 : 300;
    const round = (all: typeof b[]) => { const [x, y] = [Math.min(...all.map((c) => c.x)), Math.min(...all.map((c) => c.y))]; return { x, y, w: Math.max(...all.map((c) => c.x + c.w)) - x, h: Math.max(...all.map((c) => c.y + c.h)) - y }; };
    const out = ({ x, y, w, h }: typeof b) => x * now.zoom + now.x < 0 || y * now.zoom + now.y < 0 || (x + w) * now.zoom + now.x > width || (y + h) * now.zoom + now.y > height;
    const all = round([b, ...seen.lines.flatMap((l) => l.from === picked ? [l.to] : l.to === picked ? [l.from] : []).flatMap((id) => shown?.cards.get(id) ?? [])]);
    const zoom = Math.min(now.zoom, .92 * width / all.w, .92 * height / all.h);
    if (out(all) && zoom > .6 * now.zoom) void flow.setCenter(all.x + all.w / 2, all.y + all.h / 2, { zoom, duration });
    else if (out(b)) void flow.setCenter(b.x + b.w / 2, b.y + b.h / 2, { zoom: now.zoom, duration });
  }, [picked, shown, seen, room.w, mapped]);
  const looks = (v: View) => { set_asked(v); set_tag(null); const to = new URL(location.href); if (v === "flow" || v === "map" && paged) to.searchParams.delete("view"); else to.searchParams.set("view", v); history.replaceState(null, "", to); };
  const legend_room = system.legend.some((r) => !r.line);
  const map = useMemo(() => mapped ? tiles(paged ? system.cards : view === "pages" ? system.cards.filter((c) => c.is) : core.cards, inside, room.w - 36, room.h - 24 - TOP - slim - (legend_room ? TOP : 0)) : [], [mapped, view, paged, core, system, inside, room, slim, legend_room]);
  useHostFind(
    (typed) => found(core.cards.length ? core : system, typed.trim().toLowerCase()).slice(0, 6).map((c) => ({ id: c.id, label: c.name, icon: c.icon, ...(c.parent ? { detail: `in ${by.get(c.parent)!.name}` } : c.type && { detail: c.type }) })),
    (typed) => { set_tag(null); set_words(typed); }, pick);

  // Out of everything: where it opens, or past that, all there is
  const top = system.home ? ALL : "";
  const over = at.inside && by.get(at.inside)!.parent;
  const up = () => go(over && over !== root ? `${over}/` : top);
  useEffect(() => {
    const press = (e: KeyboardEvent) => {
      const typing = (e.target as Element).matches?.("input, textarea");
      if (e.key === "/" && !typing) { e.preventDefault(); find.current?.focus(); }
      if (e.key === "Escape") {
        if (typing) { set_words(""); find.current?.blur(); }
        else if (tag) set_tag(null);
        else if (picked) go(at.inside ? `${at.inside}/` : top);
        else if (at.inside) up();
      }
      if (e.key === "Enter" && !typing && picked && !(e.target as Element).matches?.("button, a")) enter(picked);
    };
    addEventListener("keydown", press);
    return () => removeEventListener("keydown", press);
  });

  const trail: Entry[] = [];
  for (let c = at.inside ? by.get(at.inside) : undefined; c; c = c.parent && c.parent !== root ? by.get(c.parent) : undefined) trail.unshift(c);
  const editor = () => { const to = new URL(location.href); to.searchParams.set("edit", ""); to.hash = ""; location.href = to.href; };
  const ways: View[] = paged ? ["map", "links"] : [...(flows ? ["flow" as const] : []), "relations", ...(held ? [] : ["map" as const]), ...(pages ? ["pages" as const] : [])];
  const barred = useHostBar("", "", edits ? [{ icon: "define", title: "open a copy in the editor", run: editor }] : []);
  // With the room for it the panel stays, and tells of what the layer is inside when no card is picked
  const card = picked ? by.get(picked)! : wide && inside ? by.get(inside)! : null;
  const legend = system.legend.filter((r) => view === "relations" || !r.line);
  const mention = view === "relations" && seen.lines.some((l) => l.kind === "mention" && !l.type);
  // What a card's edge says, where one here says it
  const here = mapped ? map.map((t) => by.get(t.id)!) : seen.cards;
  const edged = ([["deep", "Opens", "A thick border: there is more inside. Double-click to go in"], ["deck", "Presentation", "A stack of slides: it plays"]] as const)
    .filter(([edge]) => here.some((c) => edge === "deep" ? opens(c) : !mapped && edge_of(c) === " deck"));
  const heads: [string, Ink?][] = [["head"], ["lit"], ...new Map(seen.lines.flatMap((l) => l.ink ? [[ink_name(l.ink), l.ink] as const] : []))];

  return (
    <div className={`rd${picked ? " telling" : ""}`}>
      {!held && <header className="rd-bar">
        <span className="rd-brand">MndFlow</span>
        <div className="rd-find">
          <Glyph icon="about_search" />
          <input ref={find} type="search" value={words} onChange={(e) => set_words(e.target.value)} placeholder="Find a card" aria-label="Find a card"
            onKeyDown={(e) => { if (e.key === "Enter" && hits[0]) { pick(hits[0].id); find.current?.blur(); } }} />
          {said && <ul role="listbox" aria-label="Cards found">{hits.slice(0, 8).map((c) => <li key={c.id}><button type="button" role="option" aria-selected={false} style={inked(c.ink)} onClick={() => pick(c.id)}>
            <Glyph icon={c.icon} /><b>{c.name}</b>{c.parent && <small>in {by.get(c.parent)!.name}</small>}</button></li>)}{!hits.length && <li className="rd-none">No card says that</li>}</ul>}
        </div>
        {edits && !barred && <button type="button" className="rd-tool" onClick={editor} title="Open a copy in the editor" aria-label="Open a copy in the editor"><Glyph icon="define" /></button>}
      </header>}
      <div className="rd-main">
        <div className={`rd-canvas${slim ? " slim" : ""}`} ref={box}>
          <svg className="rd-heads" aria-hidden><defs>{heads.map(([n, ink]) => <marker key={n} style={inked(ink)} id={`rd-${n}`} viewBox="0 0 10 10" refX="9" refY="5" markerWidth="11" markerHeight="11" markerUnits="userSpaceOnUse" orient="auto"><path className={ink ? "own" : n} d="M0 0L10 5L0 10z" /></marker>)}</defs></svg>
          {mapped ? <><MapView at={{ top: TOP + slim + 12, left: 24 }} system={system} tiles={map} name={`${inside ? by.get(inside)!.name : system.title}, as a map`} look={(id) => lookOf(lit, id, picked)} onPick={pick} onEnter={enter} />
            {lost.has(inside ?? "") && <p className="rd-lost-pages" role="status">Its pages could not be read. They may be back in a moment</p>}</> : <ReactFlow nodes={nodes} edges={edges} nodeTypes={NODES} edgeTypes={EDGES} minZoom={.15} maxZoom={2.5} nodesConnectable={false} nodesDraggable={false} deleteKeyCode={null}
            zoomOnDoubleClick={false} proOptions={{ hideAttribution: true }}
            onNodeClick={(_, n) => { if (n.type === "end") { set_words(""); set_tag(tag === n.id ? null : n.id); } else pick(n.type === "frame" ? inside! : n.id); }} onNodeDoubleClick={(_, n) => { if (n.type === "card") enter(n.id); }} onPaneClick={() => { set_tag(null); set_words(""); if (picked) go(at.inside ? `${at.inside}/` : top); }} />}
          <Crumbs head={{ label: root ? by.get(root)!.name : system.home ? "All sites" : system.title, onOpen: () => go(top) }} trail={trail.map((c) => ({ id: c.id, label: c.name }))}
            onAct={(_, to) => to ? go(`${to.id}/`) : up()} />
          {ways.length > 1 && <div className="rd-views" role="group" aria-label="Shown as">
            {ways.map((v) => <button key={v} type="button" aria-pressed={view === v} title={VIEWS[v][1]} onClick={() => looks(v)}>{VIEWS[v][0]}</button>)}
          </div>}
          {!mapped && <div className="rd-zoom">
            <button type="button" className="rd-tool" onClick={() => void flow.zoomIn()} aria-label="Zoom in"><Glyph icon="add" /></button>
            <button type="button" className="rd-tool" onClick={() => void flow.zoomOut()} aria-label="Zoom out"><svg className="rd-icon" viewBox="0 0 24 24" aria-hidden><path d="M5 12h14" /></svg></button>
            <button type="button" className="rd-tool" onClick={() => void flow.fitView({ padding: clear, maxZoom: 1.15, duration: still ? 0 : 300 })} aria-label="Show it all"><Glyph icon="expand" /></button>
          </div>}
          {(legend.length > 0 || mention || edged.length > 0) && <ul className="rd-legend" aria-label="What the colors and marks mean">
            {legend.map((r) => <li key={r.name}><button type="button" aria-pressed={tag === r.name} onClick={() => { set_words(""); set_tag(tag === r.name ? null : r.name); }} title={r.text ? `${r.name}: ${r.text}` : `Light every ${r.name}`}>
              {r.status ? <Glyph icon={`status_${r.status}`} /> : r.line ? <svg viewBox="0 0 24 6" width="22" height="6" aria-hidden style={inked(r.ink)}><path className="rd-run" d="M0 3h24" /></svg> : <i style={inked(r.ink)} />}{r.name}</button></li>)}
            {edged.map(([edge, name, title]) => <li key={edge}><span title={title}><b className={`rd-edge ${edge}`} aria-hidden />{name}</span></li>)}
            {mention && <li><span><svg viewBox="0 0 24 6" width="24" height="6" aria-hidden><path className="rd-dots" d="M0 3h24" /></svg>named in passing</span></li>}
          </ul>}
        </div>
        {card && <Panel system={system} {...(home && { home })} card={card} onPick={pick} onEnter={enter} onTag={(t) => { set_words(""); set_tag(t); }} {...(picked && { onClose: () => go(at.inside ? `${at.inside}/` : top) })} here={card.id === inside} />}
        {!card && wide && <Overview system={core.cards.length ? core : system} onPick={pick} />}
      </div>
    </div>
  );
}
