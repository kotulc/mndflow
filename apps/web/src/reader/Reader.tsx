/** **The reader**: a system of cards as drawings to walk through, one place at a time. At the left is every place there is,
 *  in the middle the one shown, by whichever ways it can be (`places.ts`), and at the right what is said of it, or of the card
 *  picked. A click tells of a card and lights what it works with, a double click goes inside. Nothing here edits: a system is
 *  changed where its cards are written. Where the reader is, is in the address. */
import { Component, lazy, Suspense, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { ReactFlow, ReactFlowProvider, useReactFlow } from "@xyflow/react";
import { around, flow_of, front, is_of, layer, slides_in, slug, type End, type Entry, type Ink, type Line, type System } from "@mnd/cards";
import { step, tell_place } from "mndmap/library";
import { useHostFind, useHostTheme, type Tool } from "../host";
import { away_from, is_away } from "./away";
import { Bar, type Step, type Tab } from "./Bar";
import { edge_of, EDGES, ink_name, lookOf, NODES, type CardNode, type EndNode, type FrameNode, type LineEdge } from "./Drawn";
import { composed, gathered, KINDS, kinds_in } from "./made";
import { MapView } from "./MapView";
import { Glyph, inked, tag_ink } from "./marks";
import { Outline } from "./Outline";
import { cards_of, opens, usePages } from "./pages";
import { Overview, Panel } from "./Panel";
import { place, type ELK, type Placed } from "./place";
import { opening, systems_in, views_of, VIEWS, type View } from "./places";
import { carries, is_thing, round, thing_id, things_in, things_of } from "./things";
import { tiles, type Tile } from "./tiles";
import { arrive, leave } from "./travel";
import "@xyflow/react/dist/style.css";
import "./reader.css";

const Presented = lazy(() => import("./Present"));

/** From here on the panel is always there: a page's sidebar is, from the same width (mndsite `styles/frame.css`). */
const WIDE_ENOUGH = "(min-width: 1280px)";

/** Until there is something to see (`travel.ts` shows it). */
const HIDDEN = { opacity: 0 } as const;

/** The room under a map for what its marks mean. */
const LEGEND = 44;

/** What stands over a drawing at its edges is kept clear of when it is shown whole. */
const CLEAR = { top: "18px", bottom: "56px", x: "24px" } as const;

/** The cards whose words hold `said`, those named so first. */
export function found(system: System, said: string): Entry[] {
  if (!said) return [];
  const named = (c: Entry) => c.name.toLowerCase().includes(said);
  return system.cards.filter((c) => named(c) || [c.type, c.description, c.purpose, ...c.tags, ...c.inputs, ...c.outputs, ...c.maintains].join(" ").toLowerCase().includes(said))
    .sort((a, b) => Number(named(b)) - Number(named(a)));
}

/** All there is, side by side: where a system no one card holds opens. */
const ALL = "*";

/** How a row of the legend about a kind of block is told from a tag of its name. */
const KIND = "block:";

/** The views that are of pages. */
const PAGED: ReadonlySet<View> = new Set(["pages", "links", "away"]);

/** Where the reader is, as the address says it: `#mndfeed` is a card picked, `#mndfeed/` its inside, and nothing where the
 *  system opens (`first`). */
function spot_of(system: System, said: string, first?: string): { inside?: string; picked: string | null } {
  if (is_thing(said)) return { inside: said.replace(/\/$/, ""), picked: null };
  const card = system.cards.find((c) => c.id === said.replace(/\/$/, ""));
  if (!card || said === first) return { ...(first && said !== ALL && { inside: first }), picked: null };
  const [inside, picked] = said.endsWith("/") ? [card.id, null] : [card.parent, card.id];
  return { ...(inside && { inside }), picked };
}

/** What else the address says: the view, and the layer kept while a card of another is picked. */
const asked_of = () => { const at = new URLSearchParams(location.search); return { view: at.get("view"), in: at.get("in") }; };

const hash_of = () => { try { return decodeURIComponent(location.hash.slice(1)); } catch { return ""; } };

/** `home`: the system's own address. `from`: what the way here starts with, before the place the system opens in; without it
 *  that place is the start. `tools` are the page's own, over the drawing. */
export type ReaderProps = { system: System; elk: ELK; home?: string; from?: Step; tools?: Tool[]; /** The name of the site holding the app. */ own?: string;
  /** Held in a slide, in place of a picture: the drawing alone, with MndFlow at `open` for all the rest. */
  held?: Held };
export type Held = { open?: string };

/** Tell what holds it that there is something to see, or that it is left. */
export const say = (type: "ready" | "leave") => { if (parent !== window) parent.postMessage({ type: `mnd:${type}` }, "*"); };

export function Reader(props: ReaderProps) {
  return <ReactFlowProvider><Canvas {...props} /></ReactFlowProvider>;
}

/** The system, with the card that holds all the rest playing the walk through them where it names no presentation of its own. */
function walked(system: System): System {
  const all = front(system);
  return { ...system, cards: system.cards.map((c) => c.id === all && !c.deck ? { ...c, slides: slides_in(system) } : c) };
}

/** Says when what is drawn is about to be another drawing (`of`), while the last is still there to be seen. */
class Drawing extends Component<{ of: string; onLeave: () => void; children: ReactNode }> {
  override getSnapshotBeforeUpdate(was: { of: string }) { if (was.of !== this.props.of) this.props.onLeave(); return null; }
  override componentDidUpdate() { /* what the snapshot is for */ }
  override render() { return this.props.children; }
}

function useWide(): boolean {
  const [is, set] = useState(() => matchMedia(WIDE_ENOUGH).matches);
  useEffect(() => { const at = matchMedia(WIDE_ENOUGH); const see = () => set(at.matches); see(); at.addEventListener?.("change", see); return () => at.removeEventListener?.("change", see); }, []);
  return is;
}

const still = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

function Canvas({ system: read_in, elk, home, from, tools = [], own, held }: ReaderProps) {
  useHostTheme();
  const wide = useWide() && !held;
  const given = useMemo(() => walked(read_in), [read_in]);
  const { system, wants, lost } = usePages(given, home ?? location.href);
  const core = useMemo(() => cards_of(system), [system]);
  const things = useMemo(() => things_in(core), [core]);
  const known = useMemo(() => new Map([...system.cards, ...[...things.values()].map((t) => t.card)].map((c) => [c.id, c])), [system, things]);
  const first = useMemo(() => opening(core.cards.length ? core : system), [core, system]);
  const [hash, set_hash] = useState(hash_of);
  const [asked, set_asked] = useState(asked_of);
  const at = useMemo(() => {
    const spot = spot_of(system, is_thing(hash) && !known.has(hash.replace(/\/$/, "")) ? "" : hash, first);
    // A card picked on a drawing that is not its own layer's leaves the reader where they are
    return asked.in !== null && (known.has(hash) || known.has(asked.in) || is_away(hash)) ? { picked: hash, ...(known.has(asked.in) && { inside: asked.in }) } : spot;
  }, [system, hash, first, asked, known]);
  const { inside } = at;
  const out = useMemo(() => away_from(system, inside), [system, inside]);
  const by = useMemo(() => new Map([...known, ...out.cards.filter((c) => is_away(c.id)).map((c) => [c.id, c] as const)]), [known, out]);
  const picked = at.picked && by.has(at.picked) ? at.picked : null;
  const holder = inside ? by.get(inside) : undefined;
  const [words, set_words] = useState("");
  const [tag, set_tag] = useState<string | null>(null);
  const [playing, set_playing] = useState<{ of: System; title: string } | null>(null);
  const [room, set_room] = useState({ w: 0, h: 0 });
  const [placed, set_placed] = useState<{ of: string; is: Placed } | null>(null);
  const box = useRef<HTMLDivElement>(null);
  const scene = useRef<HTMLDivElement>(null);
  const flow = useReactFlow();

  // ── Going from place to place ──

  const read = useCallback(() => { set_hash(hash_of()); set_asked(asked_of()); tell_place(); }, []);
  useEffect(() => { tell_place(); addEventListener("popstate", read); return () => removeEventListener("popstate", read); }, [read]);
  const go = useCallback((hash: string, say: { view?: string | null; in?: string | null } = {}) => {
    const to = new URL(location.href);
    for (const [name, value] of Object.entries({ in: null, ...say })) if (value === null) to.searchParams.delete(name); else to.searchParams.set(name, value);
    to.hash = hash;
    step(to);
    read();
  }, [read]);
  /** Where it opens; an app that starts elsewhere needs it said. */
  const start = from ? first ? `${first}/` : ALL : "";
  const spot = useCallback((id?: string) => !id ? first ? ALL : start : id === first ? start : `${id}/`, [first, start]);
  const enter = useCallback((id: string) => { 
    if (is_away(id)) return;
    set_tag(null); set_words("");
    // What is made of pages is gone through as it is shown, as far as it is
    const same = asked.view && PAGED.has(asked.view as View) && views_of(system, core, id).includes(asked.view as View);
    go(by.get(id)?.is && !opens(by.get(id)) ? id : spot(id), { view: same ? asked.view : null });
  }, [go, by, spot, asked, system, core]);
  // What is drawn now, so that picking one of it moves nothing
  const drawn = useRef<ReadonlySet<string>>(new Set());
  const pick = useCallback((id: string) => {
    set_words(""); set_tag(null);
    if (drawn.current.has(id)) return go(id, { in: inside ?? "" });
    const card = by.get(id);
    // One at the top stands beside nothing: it is shown by what is inside it, or what it connects to
    if (card && !card.parent) enter(id); else go(id, { view: null });
  }, [go, inside, by, enter]);
  const unpick = () => { set_tag(null); set_words(""); if (picked) go(spot(inside)); };
  const play = useCallback((card: Entry) => set_playing({ of: given, title: card.name }), [given]);

  // The pages in the card shown, and those an address names before they are read
  useEffect(() => {
    wants(inside ?? "");
    if (asked.view === "pages" || asked.view === "away") for (const c of given.cards) { if (!c.pages) continue; let at: Entry | undefined = c; while (at && at.id !== inside) at = at.parent ? by.get(at.parent) : undefined; if (at || !inside) wants(c.id); }
    const named = !by.has(hash.replace(/\/$/, "")) && given.cards.filter((c) => hash.startsWith(`${c.id}.`)).sort((a, b) => b.id.length - a.id.length)[0];
    if (named) wants(named.id); else if (hash.startsWith(".")) wants("");
  });

  // ── What is drawn ──

  const ways = useMemo(() => views_of(system, core, inside), [system, core, inside]);
  // A page picked is shown among the pages
  const view: View = ways.find((w) => w === asked.view) ?? (picked && by.get(picked)!.is && ways.includes("pages") ? "pages" : ways[0] ?? "relations");
  const mapped = view === "pages";
  const seen = useMemo((): { cards: Entry[]; ends: End[]; lines: Line[] } => {
    // A line is in the color of the card that gives
    const colored = (got: { cards: Entry[]; ends: End[]; lines: Line[] }) => ({ ...got, lines: got.lines.map((l) => { const ink = l.kind === "data" ? by.get(l.from)?.ink : l.ink; return ink ? { ...l, ink } : l; }) });
    if (view === "connections") return is_thing(inside) ? { ...round(things.get(inside!)!, core), ends: [] } : colored(around(core, inside!));
    if (view === "away") return { ...out, ends: [] };
    if (view !== "flow") return { ...layer(view === "links" ? system : core, inside, { near: !!inside && view !== "links" }), ends: [] };
    return colored(flow_of(core, inside)!);
  }, [view, core, system, inside, by, things, out]);
  const key = `${view} ${inside ?? ""} ${seen.cards.length}`;
  const [aspect, set_aspect] = useState(1.6);
  useEffect(() => {
    const watch = new ResizeObserver(([e]) => { const { width, height } = e!.contentRect; if (!width || !height) return;
      set_room({ w: Math.round(width), h: Math.round(height) });
      // By the room with the panel shut, so that opening it moves no card
      const main = box.current!.parentElement!, panel = main.nextElementSibling as HTMLElement | null;
      const beside = !wide && panel && panel.offsetLeft > main.offsetLeft;
      set_aspect(Math.round((beside ? width + panel.offsetWidth : width) / height * 5) / 5); });
    watch.observe(box.current!);
    return () => watch.disconnect();
  }, [wide]);
  useEffect(() => {
    if (mapped) return;
    let live = true;
    void place(elk, seen.cards, seen.lines, aspect, system.show, seen.ends, view === "connections" || view === "away" ? undefined : holder).then((is) => { if (live) set_placed({ of: key, is }); });
    return () => { live = false; };
  }, [elk, seen, aspect, key, system, mapped, holder, view]);
  // The room beside an article, so that a map's edges are where a page's are (`--rd-gap`)
  const gap = wide ? 48 : 24;
  const map = useMemo(() => mapped ? tiles(composed(system), inside, room.w - 2 * gap, room.h - 12 - LEGEND) : [], [mapped, system, inside, room, gap]);

  const up = useCallback((id: string) => by.get(id)?.parent, [by]);
  // A layer opens whole, never so large that one card fills it
  useEffect(() => {
    if (placed?.of !== key) return;
    let live = true;
    const fit = () => void flow.fitView({ padding: CLEAR, maxZoom: 1.15, minZoom: .3, duration: 0 }).then(() => { if (live) requestAnimationFrame(() => arrive(scene.current, up)); });
    const t = requestAnimationFrame(() => requestAnimationFrame(fit));
    return () => { live = false; cancelAnimationFrame(t); };
  }, [placed, key, flow, up]);
  // A map is there as soon as it has its room
  useLayoutEffect(() => { if (mapped && room.w) arrive(scene.current, up); }, [mapped, key, room.w, up]);

  // What holds it shows it once there is a drawing
  const drawn_yet = mapped ? room.w > 0 : placed?.of === key;
  useEffect(() => { if (held && drawn_yet) say("ready"); }, [held, drawn_yet]);

  // ── What the light is on ──

  const near = useMemo(() => new Set(view === "connections" || view === "away" ? [] : seen.cards.filter((c) => c.parent !== inside).map((c) => c.id)), [seen, inside, view]);
  const said = words.trim().toLowerCase();
  const all = core.cards.length ? core : system;
  const hits = useMemo(() => found(all, said), [said, all]);
  // A row of the legend about a kind of line lights those lines, and what they join
  const relation = system.legend.find((r) => r.line && r.name === tag)?.line;
  const holds = useMemo(() => gathered(mapped ? composed(system) : []), [mapped, system]);
  // And one about a kind of block, the pages and sections with one
  const kind = tag?.startsWith(KIND) ? tag.slice(KIND.length) : undefined;
  const beside = useCallback((id: string) => seen.lines.flatMap((l) => l.from === id ? [l.to] : l.to === id ? [l.from] : []), [seen]);
  const lit = useMemo(() => {
    if (said) return new Set(hits.map((c) => c.id));
    // What passes: where it comes in or goes out, and the cards it passes between
    if (picked && is_thing(picked)) return new Set([...seen.ends.filter((e) => thing_id(e.name) === picked).flatMap((e) => [e.id, ...beside(e.id)]), ...seen.lines.filter((l) => carries(l, picked)).flatMap((l) => [l.from, l.to])]);
    if (kind) return new Set([...holds].flatMap(([id, held]) => held[kind] ? [id] : []));
    if (relation) return new Set(seen.lines.flatMap((l) => is_of(l, relation) ? [l.from, l.to] : []));
    if (tag) return new Set(system.cards.filter((c) => c.tags.some((t) => t === tag) || c.type === tag || c.status === tag).map((c) => c.id));
    return picked && picked !== inside ? new Set([picked, ...beside(picked)]) : null;
  }, [said, hits, tag, kind, holds, relation, picked, inside, seen, system, beside]);

  /** What a card is part of, where a drawing of another place has it. */
  const part_of = useCallback((c: Entry) => c.parent && c.parent !== inside && c.parent !== first ? by.get(c.parent)?.name : undefined, [by, inside, first]);
  const shown = placed?.of === key ? placed.is : null;
  // The frame holds only this layer's own cards, so it is not drawn round any other
  const framed = holder && !near.size && view !== "connections" && view !== "away" ? holder : undefined;
  const nodes = useMemo((): (CardNode | FrameNode | EndNode)[] => {
    if (!shown) return [];
    const put = (id: string, name: string) => { const b = shown.cards.get(id)!; return { id, position: { x: b.x, y: b.y }, width: b.w, height: b.h, draggable: false, ariaLabel: name }; };
    return [
      ...(framed ? [{ id: ":frame", type: "frame" as const, position: { x: shown.frame.x, y: shown.frame.y }, width: shown.frame.w, height: shown.frame.h, zIndex: -1, draggable: false, ariaLabel: framed.name,
        data: { card: framed, look: picked === framed.id ? "picked" : "", onPlay: play } }] : []),
      ...seen.ends.filter((e) => shown.cards.has(e.id)).map((end) => ({ ...put(end.id, end.name), type: "end" as const, data: { end, look: thing_id(end.name) === picked ? "lit picked" : lookOf(lit, end.id, null) } })),
      ...seen.cards.filter((c) => shown.cards.has(c.id)).map((card) => ({ ...put(card.id, card.name), type: "card" as const,
        data: { card, show: system.show, kids: card.kids.map((k) => by.get(k)!).filter((k) => !k.is || (view === "links" || view === "away") && k.is === "page"), near: near.has(card.id), ...(part_of(card) && { of: part_of(card)! }), inks: card.tags.map((t) => tag_ink(system, t)), look: lookOf(lit, card.id, picked) || (view === "connections" && card.id === inside ? "centre" : ""), onPick: pick, onEnter: enter, onPlay: play } }))];
  }, [shown, seen, lit, picked, near, by, pick, enter, play, system, framed, view, inside, part_of]);
  const edges = useMemo((): LineEdge[] => !shown ? [] : shown.lines.map(({ line, points, name }) => {
    const on = picked && !said && is_thing(picked) ? carries(line, picked) || [line.from, line.to].some((id) => thing_id(seen.ends.find((e) => e.id === id)?.name ?? "") === picked) : relation && !said ? is_of(line, relation) : picked && !said && !tag ? line.from === picked || line.to === picked : lit ? lit.has(line.from) && lit.has(line.to) : false;
    return { id: `${line.from}>${line.to}`, source: line.from, target: line.to, type: "line" as const, focusable: false, data: { line, points, ...(name && { name }), look: on ? "lit" : lit ? "quiet" : "" } };
  }), [shown, lit, picked, said, tag, relation, seen]);

  // A picked card is brought into sight, with what it works with where that leaves it large enough to read
  useEffect(() => {
    const b = picked && shown?.cards.get(picked);
    if (!b || !box.current || mapped) return;
    const now = flow.getViewport();
    const { width, height } = box.current.getBoundingClientRect();
    const duration = still() ? 0 : 300;
    const round = (all: typeof b[]) => { const [x, y] = [Math.min(...all.map((c) => c.x)), Math.min(...all.map((c) => c.y))]; return { x, y, w: Math.max(...all.map((c) => c.x + c.w)) - x, h: Math.max(...all.map((c) => c.y + c.h)) - y }; };
    const out = ({ x, y, w, h }: typeof b) => x * now.zoom + now.x < 0 || y * now.zoom + now.y < 0 || (x + w) * now.zoom + now.x > width || (y + h) * now.zoom + now.y > height;
    const whole = round([b, ...beside(picked).flatMap((id) => shown?.cards.get(id) ?? [])]);
    const zoom = Math.min(now.zoom, .92 * width / whole.w, .92 * height / whole.h);
    if (out(whole) && zoom > .6 * now.zoom) void flow.setCenter(whole.x + whole.w / 2, whole.y + whole.h / 2, { zoom, duration });
    else if (out(b)) void flow.setCenter(b.x + b.w / 2, b.y + b.h / 2, { zoom: now.zoom, duration });
  }, [picked, shown, beside, room.w, mapped]);
  useEffect(() => { drawn.current = new Set(mapped ? map.flatMap(function each(t: Tile): string[] { return [t.id, ...t.kids.flatMap(each)]; }) : [...seen.cards.map((c) => c.id), ...seen.ends.map((e) => thing_id(e.name)), ...seen.lines.filter((l) => l.kind === "data").flatMap((l) => l.label.split(", ").map(thing_id))]); }, [mapped, map, seen]);

  // ── What stands round it ──

  const looks = (v: View) => { set_tag(null); go(spot(inside), { view: v === ways[0] ? null : v }); };
  useHostFind(
    (typed) => found(all, typed.trim().toLowerCase()).slice(0, 6).map((c) => ({ id: c.id, label: c.name, icon: c.icon, ...(c.parent ? { detail: `in ${by.get(c.parent)!.name}` } : c.type && { detail: c.type }) })),
    (typed) => { set_tag(null); set_words(typed); }, pick);

  /** The way here: from where the reader comes, or else the place the system opens in, through every card that holds this. */
  const way: Step[] = [];
  for (let c = holder; c && (from || c.id !== first); c = c.parent ? by.get(c.parent) : undefined) way.unshift({ label: c.name, run: () => enter(c!.id) });
  if (is_thing(inside) && from && first) way.unshift({ label: by.get(first)!.name, run: () => go(start) });
  if (from && !holder) way.push({ label: system.title, run: () => go(start) });
  const trail = [from ?? { label: first ? by.get(first)!.name : system.title, run: () => go(start) }, ...way];
  const tabs = ways.map((v): Tab => ({ id: v, label: VIEWS[v].name, title: VIEWS[v].says, pressed: view === v, run: () => looks(v) }));
  useEffect(() => {
    const press = (e: KeyboardEvent) => {
      if (playing || (e.target as Element).matches?.("input, textarea, dialog *")) return;
      if (e.key === "Escape") { if (tag) set_tag(null); else if (picked) unpick(); else if (held) say("leave"); else trail.at(-2)?.run(); }
      if (e.key === "Enter" && picked && !(e.target as Element).matches?.("button, a")) enter(picked);
    };
    addEventListener("keydown", press);
    return () => removeEventListener("keydown", press);
  });

  // What is listed at the left is of the nearest system, or part with parts, round a page or a card; at an input or output, of the one come from
  const systems = useMemo(() => systems_in(core, own), [core, own]);
  const listed = useRef<string | undefined>(first);
  if (!is_thing(inside)) { let at = holder; while (at?.parent && (at.is || !core.cards.some((c) => c.parent === at!.id)) && !systems.some((c) => c.id === at!.id)) at = by.get(at.parent); listed.current = at?.id; }
  const of = listed.current;
  const passing = useMemo(() => things_of(core, things, of), [core, things, of]);
  const parts = useMemo(() => core.cards.filter((c) => c.parent === of && !c.outside), [core, of]);
  const within = useMemo(() => { for (let at = of; at; at = by.get(at)?.parent) if (systems.some((c) => c.id === at)) return at; return undefined; }, [of, by, systems]);
  const card = picked ? by.get(picked)! : wide ? holder : undefined;
  const legend = mapped ? [] : system.legend.filter((r) => !r.line || view === "relations");
  // The kinds of block there are in what is mapped
  const blocks = useMemo(() => {
    const all: Record<string, number> = {};
    for (const t of map) for (const [k, n] of Object.entries((by.get(t.id)!.is === "section" ? by.get(t.id)!.holds : holds.get(t.id)) ?? {})) all[k] = (all[k] ?? 0) + n;
    return kinds_in(all);
  }, [map, by, holds]);
  const mention = view === "relations" && seen.lines.some((l) => l.kind === "mention" && !l.type);
  // What a card's edge says, where one here says it
  const edged = mapped ? [] : ([["deep", "Opens", "A thick border: there is more inside. Double-click to go in"], ["deck", "Presentation", "A stack of slides: it plays"]] as const).filter(([edge]) => seen.cards.some((c) => edge_of(c) === ` ${edge}`));
  const heads: [string, Ink?][] = [["head"], ["lit"], ...new Map(seen.lines.flatMap((l) => l.ink ? [[ink_name(l.ink), l.ink] as const] : []))];

  return (
    <div className="rd">
      <div className="rd-main">
        {!held && <Outline systems={systems} own={!!own && !!systems[0] && slug(systems[0].name) === own} {...(within && { at: within })} {...(of && { of: by.get(of)! })} parts={parts} things={passing} picked={picked ?? inside ?? null} onEnter={enter} onPick={pick} />}
        <main>
          <Bar {...{ trail, tabs, tools }} find={{ words, hits, name: (id) => by.get(id)!.name, onWords: set_words, onPick: pick }}
            out={held && { href: () => { const to = new URL(held.open ?? home ?? location.href); to.search = new URLSearchParams([["view", view], ...(asked.in !== null ? [["in", asked.in]] : [])] as [string, string][]).toString(); to.hash = hash || (first ? `${first}/` : ALL); return to.href; } }} />
          <div className="rd-canvas" ref={box} onClick={(e) => { if (mapped && !(e.target as Element).closest("button, a, input")) unpick(); }}>
            <Drawing of={key} onLeave={() => leave(scene.current)}>
              <div className="rd-scene" ref={scene} data-inside={inside} style={HIDDEN}>
                <svg className="rd-heads" aria-hidden><defs>{heads.map(([n, ink]) => <marker key={n} style={inked(ink)} id={`rd-${n}`} viewBox="0 0 10 10" refX="9" refY="5" markerWidth="11" markerHeight="11" markerUnits="userSpaceOnUse" orient="auto"><path className={ink ? "own" : n} d="M0 0L10 5L0 10z" /></marker>)}</defs></svg>
                {mapped ? <><MapView holds={holds} at={{ top: 0, left: gap }} system={system} tiles={map} name={VIEWS.pages.title(holder?.name ?? system.title)} look={(id) => lookOf(lit, id, picked)} onClear={unpick} onPick={pick} onEnter={enter} />
                {lost.has(inside ?? "") && <p className="rd-lost-pages" role="status">Its pages could not be read. They may be back in a moment</p>}</> : <ReactFlow nodes={nodes} edges={edges} nodeTypes={NODES} edgeTypes={EDGES} minZoom={.15} maxZoom={2.5} nodesConnectable={false} nodesDraggable={false} deleteKeyCode={null}
                zoomOnDoubleClick={false} proOptions={{ hideAttribution: true }}
                onNodeClick={(_, n) => { if (n.type === "end") { const id = thing_id(n.data.end.name); if (picked === id) unpick(); else pick(id); } else if (n.type === "card") pick(n.id); else unpick(); }} onNodeDoubleClick={(_, n) => { if (n.type === "card") enter(n.id); else if (n.type === "end") enter(thing_id(n.data.end.name)); }} onPaneClick={unpick} />}
              </div>
            </Drawing>
            {!mapped && <div className="rd-zoom">
              <button type="button" className="rd-tool" onClick={() => void flow.zoomIn()} aria-label="Zoom in"><Glyph icon="add" /></button>
              <button type="button" className="rd-tool" onClick={() => void flow.zoomOut()} aria-label="Zoom out"><svg className="rd-icon" viewBox="0 0 24 24" aria-hidden><path d="M5 12h14" /></svg></button>
              <button type="button" className="rd-tool" onClick={() => void flow.fitView({ padding: CLEAR, maxZoom: 1.15, duration: still() ? 0 : 300 })} aria-label="Show it all"><Glyph icon="expand" /></button>
            </div>}
            {view === "away" && !seen.lines.length && <p className="rd-lost-pages" role="status">No page here links to another site</p>}
            {(legend.length > 0 || blocks.length > 0 || mention || edged.length > 0) && <ul className="rd-legend" aria-label="What the colors and marks mean">
              {blocks.map(([k, n]) => <li key={k}><button type="button" aria-pressed={kind === k} title={`Light what has one: ${KINDS[k]!.name.toLowerCase()}`} onClick={() => { set_words(""); set_tag(kind === k ? null : KIND + k); }}><span className="rd-kind" style={inked(KINDS[k]!.ink)}><Glyph icon={KINDS[k]!.icon} /></span>{KINDS[k]!.name} <small>{n}</small></button></li>)}
              {legend.map((r) => <li key={r.name}><button type="button" aria-pressed={tag === r.name} onClick={() => { set_words(""); set_tag(tag === r.name ? null : r.name); }} title={r.text ? `${r.name}: ${r.text}` : `Light every ${r.name}`}>
                {r.status ? <Glyph icon={`status_${r.status}`} /> : r.line ? <svg viewBox="0 0 24 6" width="22" height="6" aria-hidden style={inked(r.ink)}><path className="rd-run" d="M0 3h24" /></svg> : <i style={inked(r.ink)} />}{r.name}</button></li>)}
              {edged.map(([edge, name, title]) => <li key={edge}><span title={title}><b className={`rd-edge ${edge}`} aria-hidden />{name}</span></li>)}
              {mention && <li><span><svg viewBox="0 0 24 6" width="24" height="6" aria-hidden><path className="rd-dots" d="M0 3h24" /></svg>named in passing</span></li>}
            </ul>}
          </div>
        </main>
        {card ? <Panel system={system} {...(home && { home })} card={card} onPick={pick} onEnter={enter} onTag={(t) => { set_words(""); set_tag(t); }} onPlay={play} {...(picked && { onClose: unpick })} here={card.id === inside} {...((out.links.has(card.id) && view === "away" || is_away(card.id)) && { links: out.links.get(card.id)! })} {...(things.has(card.id) && { thing: things.get(card.id)! })} />
          : wide && <Overview system={system} of={all} onPlay={() => set_playing({ of: all, title: system.title })} />}
      </div>
      {playing && <Suspense fallback={null}><Presented {...playing} onClose={() => set_playing(null)} /></Suspense>}
    </div>
  );
}
