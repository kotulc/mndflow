/** The workspace explorer: the host's sections, each listing what the pick above holds — a
 *  header, then its rows, every branch folded until opened. **The explorer browses; the canvas is
 *  the target**: choosing a row holds it in its section and puts that section in focus, and
 *  opening one (Enter, double-click, →) is what moves the canvas; whether a choice inside the
 *  open structure moves it too is the host's. The pick is lit strongly, and only while picked;
 *  the rows the canvas draws and each section's pick subtly. */

import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { about_of, at_cut, children, domain_of, drop_of, frozen, is_folder, is_inside,
         is_layer_view, holds_defs, lit, may_hold, model_of, name_taken, new_id, on_side,
         owner_def, packages, path,
         shown_name,
         type Act, type Graph, type Id, type Registry, type View } from "@mnd/core";
import { Icon, Name, NamingContext, Rail, Swatch, type IconName, type SwatchAttrs } from "@mnd/theme";
import { Menu } from "./Menu";
import type { Chain } from "./chain";
import { end_of, listed_of, mark_icon, OPENED, opened, parent_of, tree_of,
         type Nest, type Row } from "./rows";

/** What a host may hand a row: its colour, as the attributes the card table reads, and a count;
 *  and a swatch to wear for its icon (theme `Swatch`), as the same attributes. */
export type RowLook = { tint?: SwatchAttrs; count?: number; swatch?: SwatchAttrs };

export type ExplorerProps = {
  graph: Graph;
  /** What the canvas draws: the section it looks at, how, and the layer. */
  view: View;
  /** What an action would act on. Takes the accent, and reads first. */
  picked: readonly Id[];
  /** What the canvas draws, by id: its rows wear a faint wash, grouping what is in view. */
  drawn?: ReadonlySet<Id>;
  /** Which branches are shut. Session state, handed down. */
  folded: readonly Id[];
  /** Told `rename` on F2, plus whatever the offered list names. */
  onAct: Act;
  /** A row opened — Enter, a double click, or → — for the canvas to draw. A part names the usage
   *  it was reached through. */
  onOpen?: (row: { at: number; id: Id; via?: Id }) => void;
  /** ← and Backspace: the canvas leaves for the layer above. */
  onLeave?: () => void;
  /** A section's header clicked: the canvas draws that section whole, from above. */
  onSection?: (at: number) => void;
  /** A library row chosen: a type or a tag, for the tray to show. */
  onNamed?: (id: Id) => void;
  /** The library row the tray shows, lit as a pick is. */
  holding?: Id | null;
  /** A package's group of types or tags chosen: its registry opens. */
  onRegistry?: (registry: Registry) => void;
  /** The registry open, lit as a pick is. */
  registry?: Registry | null;
  onFold: (id: Id, shut: boolean) => void;
  onPick: (ids: Id[]) => void;
  /** The usage the picks are seen through (the session's `route`); unsaid, the layer seen from
   *  inside. */
  route?: Id | null;
  /** Whether right-click opens this engine's offered list. */
  menu?: boolean;
  /** Which bar tools to show, each on its own. Defaults preserve mndflow; set false to hide. */
  tools?: {
    filter?: boolean;
    block?: boolean;
    folder?: boolean;
    remove?: boolean;
    /** The bar's fold: every section at once. */
    fold?: boolean;
  };
  /** Whether the panel is open; folded, it is a rail at its edge. Without `onShow`, always open. */
  open?: boolean;
  onShow?: (open: boolean) => void;
  /** A host's own tools, drawn after the filter and ahead of the bar's own. */
  extra?: ReactNode;
  /** The host's sections and what each holds. */
  chain: Chain;
  /** A block row's colour edge and quiet count, where the host has them; never asked of a package
   *  or a folder. */
  rowLook?: (id: Id) => RowLook;
  /** The models' tree as the host's map reads it, so the models list what the map draws; absent,
   *  the models list the graph's own tree. */
  models?: readonly Nest[];
  /** Whether the arrows walk the tree by level: up and down among the rows under one holder, left
   *  to the holder, right to the first row it holds. The way to the row walked to opens, and
   *  nothing shuts. A row walked to is chosen as a plain click chooses it. */
  keys?: boolean;
  /** **Whether a package shows on the maps** (2026-11-21): asked of a package root's row, which
   *  wears an eye to toggle it — the viewer's choice, never the file's. */
  shown?: (pkg: Id) => boolean;
  onShown?: (pkg: Id, show: boolean) => void;
};

/** What a definition is called until it is named. */
const DEFINITION = "definition";

/** The keys that walk the tree. */
const WALK = ["ArrowDown", "ArrowUp", "ArrowRight", "ArrowLeft"];

/** The indent, and where each guide line sits under its mark. */
const STEP = 14;
const MARK_SIZE = 14;
const GUIDE = 8 + MARK_SIZE / 2;

/** How wide the panel may be dragged. */
const WIDTH = { least: 168, most: (seen: number) => seen / 3, first: 168 };


/** Where a drop on a row would land. */
function seam(e: React.DragEvent): "in" | "above" | "below" {
  const box = e.currentTarget.getBoundingClientRect();
  const at = (e.clientY - box.top) / (box.height || 1);
  return at < 0.3 ? "above" : at > 0.7 ? "below" : "in";
}

/** Where a row made under `at` reads: after the last row of its branch, one step in. Rows of the
 *  section in focus answer first, as a block may list in two. */
function after(rows: readonly Row[], at: Id, focus?: number) {
  const of = (r: Row) => r.of === "block" && r.ref === at;
  const focused = rows.findIndex((r) => of(r) && r.at === focus);
  const i = focused >= 0 ? focused : rows.findIndex(of);
  if (i < 0) return { index: rows.length, depth: 0 };
  return { index: end_of(rows, i), depth: rows[i]!.depth + 1 };
}

/** A row being named before it exists: enter makes it, escape or leaving drops it. */
function Draft({ icon, word, depth, onDone }: {
  icon: IconName; word: string; depth: number;
  onDone: (label: string | null) => void;
}) {
  /** Settled once, so the blur that follows enter drops nothing. */
  const settled = useRef(false);
  const done = (label: string | null) => {
    if (settled.current) return;
    settled.current = true;
    onDone(label);
  };

  return (
    <li className="draft" style={{ paddingLeft: 8 + depth * STEP }}>
      <span className="mark"><Icon name={icon} size={MARK_SIZE} /></span>
      <input className="label" autoFocus spellCheck={false} placeholder={word}
             aria-label={`name the ${word}`}
             onKeyDown={(e) => {
               e.stopPropagation();
               if (e.key === "Enter") done(e.currentTarget.value.trim() || word);
               else if (e.key === "Escape") done(null);
             }}
             onBlur={() => done(null)} />
    </li>
  );
}

/** The layer a drop would join: the block itself when it lands *in* it, its holder when it lands
 *  beside it. */
function landing(graph: Graph, over: { ref: Id; where: "in" | "above" | "below" } | null) {
  if (!over) return null;
  return over.where === "in" ? over.ref : graph.blocks[over.ref]?.parent ?? graph.root;
}

/** A fold toggle, one look for the bar's and each section's: what it does next, as a tip and
 *  an icon. */
function Fold({ icon, tip, onToggle }: { icon: IconName; tip: string; onToggle: () => void }) {
  return (
    <button className="fold" title={tip} onClick={(e) => { e.stopPropagation(); onToggle(); }}>
      <Icon name={icon} size={MARK_SIZE} />
    </button>
  );
}


export function Explorer(props: ExplorerProps) {
  const { graph, view, picked, folded, onAct, onFold, onPick, onOpen, onLeave,
          menu: offered = true, chain, keys = false, tools: bar = {}, onShow } = props;
  const show = {
    filter: bar.filter !== false,
    block: bar.block !== false,
    folder: bar.folder !== false,
    remove: bar.remove !== false,
    fold: bar.fold !== false,
  };
  /** What is in hand: the selection when a picked row is dragged. */
  const [dragging, set_dragging] = useState<readonly Id[]>([]);
  /** A package row in hand: dragged among the packages, it reorders them. */
  const [moving, set_moving] = useState<Id | null>(null);
  /** Where a shift-click range runs from. */
  const [anchor, set_anchor] = useState<Id | null>(null);
  const [over, set_over] = useState<{ id: Id; ref: Id; where: "in" | "above" | "below" } | null>(null);
  /** Whether the drop would land on the panel itself, which is the workspace. */
  const [out, set_out] = useState(false);
  const [menu, set_menu] = useState<{ x: number; y: number; id?: Id } | null>(null);
  /** How wide the panel is, and where a drag of its edge started. */
  const [width, set_width] = useState(WIDTH.first);
  const grip = useRef<{ x: number; w: number } | null>(null);
  /** The row being renamed in place. */
  const [naming, set_naming] = useState<Id | null>(null);
  /** A block or folder being named in place, before it is made. */
  /** What is being drafted: a block, a folder, a definition, or a part of one. */
  const [draft, set_draft] = useState<{ parent: Id; type?: string; def?: boolean;
                                        extends?: Id; part?: boolean } | null>(null);
  /** A draft extending base `model` is a new model. */
  const modeled = draft?.def && draft.extends === "model";

  /** Each section's own branches, so unfolding its header opens what it heads and nothing else,
   *  and every row as the arrows walk them. Read off the tree fully open, so a shut branch's own
   *  branches still count. */
  const sections = useMemo(() => {
    const all = tree_of(graph, [], chain, true, props.models);
    const out = new Map<Id, Id[]>();
    for (let i = 0; i < all.length; i++) {
      if (all[i]!.depth) continue;
      const kin: Id[] = [];
      for (let j = i + 1; j < all.length && all[j]!.depth > 0; j++) {
        if (all[j]!.kids > 0) kin.push(all[j]!.id);
      }
      out.set(all[i]!.id, kin);
    }
    /** Whether the section in focus lists the definition side. */
    const slice = chain.slices[chain.at]!;
    const library = slice.lists === "domain" || (slice.lists === undefined && slice.cut !== null);
    return { folds: out, all, library };
  }, [graph, chain?.at, chain?.held.join("|"), props.models]);

  /** Whether a row is shut: a section's header once folded; every branch until it was opened. */
  const is_shut = (r: Row) => (r.of === "pack" ? folded.includes(r.id) : !opened(folded, r.id));
  /** Folding a row: a header remembers that it was shut, a branch that it was opened. */
  const fold = (r: Row, close: boolean) =>
    (r.of === "pack" ? onFold(r.id, close) : onFold(`${OPENED}${r.id}`, !close));

  /** Folding a section hides everything in it; unfolding it shows everything, every branch open.
   *  A usage's parts stay as they were, listed only once it is opened. */
  const fold_section = (id: Id, close: boolean) => {
    onFold(id, close);
    if (!close) {
      for (const b of sections.folds.get(id) ?? []) {
        if (!opened(folded, b)) onFold(`${OPENED}${b}`, true);
      }
    }
  };

  /** The canvas reveals its own rows, never another section's: a new layer opens the way to it,
   *  and a new pick inside it opens the way to that pick — on a map, the pick's own row too, so
   *  the home's model shows what it holds — in the section the canvas looks at, once each.
   *  **A row chosen here keeps its own fold** (2026-11-05): walking past a block never spills
   *  what it holds. A row chosen in another section is never a reason to unfold this one,
   *  and folding a row again is the user's until the layer or the pick changes. */
  const layer = is_layer_view(view.kind) ? view.layer : null;
  const lists = chain.slices[view.at]?.lists;
  /** A pick the canvas shows: under its layer, on the side its section lists. */
  const shows = (id: Id) => (!layer || id === layer || path(graph, id).some((b) => b.id === layer))
    && on_side(graph, id, lists);
  /** On a map, what the view brought into sight counts as picked: the home's first model. */
  const sighted = !layer && view.pick && !picked.includes(view.pick) ? [view.pick] : [];
  const revealed = [...picked, ...sighted].filter(shows);
  const seen = [...revealed, layer].join("|");
  const done = useRef({ seen, rows: new Set<Id>() });
  useEffect(() => {
    if (done.current.seen !== seen) done.current = { seen, rows: new Set() };
    /** A pick or layer the explorer did not choose: the canvas reveals its row again. */
    if (chosen.current && !revealed.includes(chosen.current) && layer !== chosen.current) {
      chosen.current = null;
    }
    const way = [...revealed, ...(layer ? [layer] : [])].flatMap((id) => [...holders(graph, id)]);
    const up = new Set([...way, ...(layer ? [layer] : revealed)]);
    const own = new Set(way);
    for (const r of sections.all) {
      if (!r.kids || r.at !== view.at || !up.has(r.ref) || done.current.rows.has(r.id)) continue;
      if (r.ref === chosen.current && !own.has(r.ref)) continue;
      done.current.rows.add(r.id);
      if (is_shut(r)) fold(r, false);
    }
  }, [seen, sections]);
  const rows = tree_of(graph, folded, chain, false, props.models);
  /** The lowest open layer, under every branch alike: each open branch with no open branch
   *  inside it. The bar's fold shuts them, a layer a click, until only the top rows show; with
   *  none left, it opens every section whole. */
  const open_branch = (r: Row) => r.depth > 0 && r.kids > 0 && !is_shut(r);
  const foldable = rows.filter((r, i) => {
    if (!open_branch(r)) return false;
    for (let j = i + 1; j < end_of(rows, i); j++) if (open_branch(rows[j]!)) return false;
    return true;
  });
  const fold_all = () => (foldable.length ? foldable.forEach((r) => fold(r, true))
    : [...sections.folds.keys()].forEach((id) => fold_section(id, false)));
  /** A section's own open branches, its top rows apart. */
  const open_in = (head: Row) => rows.filter((r) => r.at === head.at && open_branch(r));
  /** A section's chevron folds its branches and never its top rows: with any open it shuts
   *  them all, else it opens every one — showing the section first where it was hidden. */
  const fold_branches = (head: Row) => {
    const open_now = open_in(head);
    if (open_now.length) { open_now.forEach((r) => fold(r, true)); return; }
    fold_section(head.id, false);
  };
  /** The section in focus, and whether the bar's tools answer for definitions there: a section
   *  cut above its blocks' structure lists trees. */
  const focus = chain.at;
  const library = sections.library;
  /** The layer seen from inside, where the canvas looks into one; anything else has none. */
  const open = is_inside(view.kind) ? view.layer : null;
  /** The row each block lights: its own, or a group's nearest listed holder's. */
  const as_row = (id: Id | null | undefined) => (id ? listed_of(graph, id) : id);
  const held = chain.held.map(as_row);
  /** The picks the section in focus lists: in the tree read whole, or a part shown open. */
  const mine = picked.map((id) => as_row(id)!)
    .filter((id) => [sections.all, rows].some((all) =>
      all.some((r) => r.at === focus && r.ref === id)));
  /** **The focus is lit strongly: only the picks it lists**, by core's one rule (`lit`) — a part
   *  only under the usage the picks were made through. Letting go on the canvas lets go here. */
  const route = props.route === undefined ? open : props.route;
  const lights = (r: Row) => r.at === focus && r.pick !== undefined && r.of === "block"
    && mine.length > 0 && lit(graph, mine, route, r.ref, r.via);
  /** A section drawn whole, nothing in sight or picked: its header row is what the canvas shows,
   *  lit as a picked row is, as the crumbs read only its label. */
  const whole = !is_layer_view(view.kind) && !view.pick && !picked.length;
  /** **The one row wearing the accent's edge: what the canvas shows**, in the section it looks
   *  at — the layer seen from inside, else what it brought into sight, else the section's header. */
  const shown = as_row(is_layer_view(view.kind) ? view.layer : view.pick ?? null);
  const drawn_at = rows.findIndex((r) => r.of === "block" && r.at === view.at && r.ref === shown
    && !r.via);
  const drawn_row = whole ? `@${chain.slices[view.at]?.id}` : rows[drawn_at]?.id;
  /** **What is in view**, lit subtly: the rows of the section the canvas looks at that it draws,
   *  as the host hands them. */
  const in_view = (r: Row) => r.of === "block" && r.at === view.at && !r.via
    && !!props.drawn?.has(r.ref);
  /** What each other section holds, lit subtly. */
  const holds = (r: Row) => r.at !== undefined && r.at !== focus
    && r.pick !== undefined && held[r.at] === r.pick;
  /** Only blocks answer a block question. */
  const blocks = rows.filter((r) => r.of === "block" && (focus === undefined || r.at === focus));
  /** Where something new goes: what you picked, where it can hold one and is the workspace's,
   *  else where you are. */
  const about = about_of(graph, open ?? null, picked);
  const target = may_hold(graph, about) && !frozen(graph, about) ? about : open ?? graph.root;
  /** What the delete would take, which is a pick and never the layer standing in for one. */
  const one = picked.length === 1 ? picked[0]! : null;
  /** The layer a drop would join. */
  const zone = landing(graph, over);
  /** The definition held in focus, which the bar's delete takes on the library. */
  const def = library && chain ? chain.held[chain.at] ?? null : null;
  /** A definition, or a part of one, that may be given a part: it can hold, and its package is
   *  the workspace's. Its parts list under it in the library. */
  const holds_parts = (id: Id | null | undefined): id is Id => {
    const b = id ? graph.blocks[id] : undefined;
    return !!b && (!!b.def || !!owner_def(graph, b.id)) && may_hold(graph, b.id)
      && !frozen(graph, b.id);
  };
  const library_at = chain.slices.findIndex((s) => s.lists === "domain");
  /** A model's parts are drawn, so they are added in the models. */
  const part_home = library && holds_parts(def) && !model_of(graph, def) ? def : null;
  const menu_def = library_at >= 0 && menu?.id && graph.blocks[menu.id]?.def ? menu.id : null;
  /** Where the bar's add puts a block: under the row held in focus where it may hold one, else
   *  under the workspace: every other package is frozen. */
  const held_row = chain.held[focus];
  const under_at = held_row && graph.blocks[held_row] ? held_row : graph.root;
  const under = may_hold(graph, under_at) && !frozen(graph, under_at) ? under_at : graph.root;
  /** Where a new folder goes: on the library, in the workspace's package or folder in focus, else
   *  beside the workspace definition in focus. */
  const filed = (id: Id) => graph.blocks[id]?.parent === null || is_folder(graph, id);
  const shelf = !library ? target
    : !def || !graph.blocks[def] || frozen(graph, def) ? null
    : filed(def) ? def : graph.blocks[def]!.def ? graph.blocks[def]!.parent : null;

  /** Which name is open, and where what was typed lands: a block or a definition. */
  const typing = useMemo(() => ({
    id: naming,
    done: (label: string | null) => {
      const row = rows.find((r) => r.id === naming);
      set_naming(null);
      if (!row || label === null) return;
      if (row.of === "block") onAct("rename", { id: row.ref, name: label });
    },
  }), [naming, onAct, rows]);

  /** What a click on a block row means. Plain is *this one, and go there*; with the toggle key it
   *  adds or drops one, and with shift it takes the run between the anchor and here. */
  const clicked = (e: React.MouseEvent, r: Row) => {
    const id = r.ref;
    if (e.shiftKey && anchor) {
      const from = blocks.findIndex((x) => x.ref === anchor);
      const to = blocks.findIndex((x) => x.ref === id);
      if (from >= 0 && to >= 0) {
        const [a, b] = from < to ? [from, to] : [to, from];
        onPick(blocks.slice(a, b + 1).map((x) => x.ref));
        return;
      }
    }
    set_anchor(id);
    if (e.ctrlKey || e.metaKey) {
      onPick(picked.includes(id) ? picked.filter((x) => x !== id) : [...picked, id]);
      return;
    }
    choose(r);
  };

  /** The row last chosen here, which the canvas's reveal leaves folded as it was. */
  const chosen = useRef<Id | null>(null);

  /** A row chosen as a plain click chooses it: held in its section. Browsing moves nothing. */
  const choose = (r: Row) => {
    if (r.at === undefined || r.pick === undefined) return;
    chosen.current = r.ref;
    if (r.of === "block") set_anchor(r.ref);
    chain.onChoose(r.at, r.pick, r.via);
  };

  /** A row opened: chosen, unfolded to show what it holds, and handed to the host for the canvas
   *  to draw. */
  const opening = (r: Row) => {
    if (r.at === undefined || r.pick === undefined) return;
    choose(r);
    chosen.current = null;
    if (r.kids && is_shut(r)) fold(r, false);
    onOpen?.({ at: r.at, id: r.pick, ...(r.via ? { via: r.via } : {}) });
  };

  /** The arrows walk the whole tree by level, shut branches too, from the first row lit — **as a
   *  map's chips nest**: up and down to the row before or after at the same level, under the same
   *  holder, past a section's first or last top row to the section above or below; ← to its
   *  holder, → to the first row it holds. Enter opens, F2 renames, Backspace leaves. */
  useEffect(() => {
    if (!keys) return;
    const all = sections.all;
    /** A row's holder; -1 where there is none. */
    const up = (i: number) => parent_of(all, i);
    const can = (r: Row) => r.pick !== undefined;
    /** The nearest choosable holder in the same section, the workspace never, as choosing it
     *  picks nothing; -1 where there is none. */
    const holder = (i: number) => {
      let j = up(i);
      while (j >= 0 && !can(all[j]!)) j = up(j);
      return j >= 0 && all[j]!.at === all[i]!.at && all[j]!.ref !== graph.root ? j : -1;
    };
    /** The first choosable row it holds; -1 where it holds none. */
    const first_child = (i: number) => {
      for (let j = i + 1; j < end_of(all, i); j++) {
        if (all[j]!.depth === all[i]!.depth + 1 && can(all[j]!)) return j;
      }
      return -1;
    };
    /** The next choosable row at its level under its holder, `by` 1 after or -1 before. */
    const sibling = (i: number, by: 1 | -1) => {
      const d = all[i]!.depth;
      for (let j = i + by; j >= 0 && j < all.length && all[j]!.depth >= d; j += by) {
        if (all[j]!.depth === d && can(all[j]!)) return j;
      }
      return -1;
    };
    const key = (e: KeyboardEvent) => {
      const typing = e.target instanceof HTMLElement
        && e.target.closest("input, textarea, select, button, [contenteditable='true']");
      const plain = !e.altKey && !e.ctrlKey && !e.metaKey && !e.shiftKey;
      const own = [...WALK, "Enter", "F2", "Backspace"];
      if (typing || !plain || e.defaultPrevented || !own.includes(e.key)) return;
      e.preventDefault();
      /** What a section holds, as its row. */
      const held_in = (n: number) => all.findIndex((r) => r.at === n && can(r)
        && r.pick === held[n] && !r.via);
      const first_in = (n: number) => all.findIndex((r) => can(r) && r.at === n);
      /** The pick's own row first: its stand-ins light too, wherever they list. */
      const own_at = all.findIndex((r) => lights(r) && mine.includes(r.ref) && !r.via);
      const lit_at = own_at >= 0 ? own_at : all.findIndex(lights);
      const at = lit_at >= 0 ? lit_at : held_in(chain.at);
      if (e.key === "Enter") { if (at >= 0) opening(all[at]!); return; }
      if (e.key === "F2") {
        const r = at >= 0 ? all[at]! : null;
        if (r && r.of === "block" && !frozen(graph, r.ref)) set_naming(r.id);
        return;
      }
      if (e.key === "Backspace") { onLeave?.(); return; }
      /** From the row lit; else from what the section in focus holds; else its first row. */
      const first = first_in(chain.at);
      if (at < 0) { if (first >= 0) choose(all[first]!); return; }
      const to = e.key === "ArrowLeft" ? holder(at)
        : e.key === "ArrowRight" ? first_child(at)
        : sibling(at, e.key === "ArrowDown" ? 1 : -1);
      if (to < 0) {
        /** Past a section's first or last top row, the section above or below. */
        const n = chain.at + (e.key === "ArrowDown" ? 1 : -1);
        const top = holder(at) < 0 && (e.key === "ArrowDown" || e.key === "ArrowUp");
        if (!top || n < 0 || n >= chain.slices.length) return;
        const land = held_in(n) >= 0 ? held_in(n) : first_in(n);
        if (land >= 0) choose(all[land]!);
        return;
      }
      // The way to the row walked to opens; nothing shuts.
      for (let j = up(to); j >= 0; j = up(j)) {
        if (is_shut(all[j]!)) fold(all[j]!, false);
      }
      choose(all[to]!);
    };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  });

  /** Where a drop on a row lands; nothing sits beside the workspace, so its drops land in it. */
  const where_on = (e: React.DragEvent, ref: Id) => (ref === graph.root ? "in" : seam(e));

  /** What a drag off this row carries: the pick, or the row. */
  const load = (id: Id): Id[] =>
    picked.includes(id) ? blocks.filter((r) => picked.includes(r.ref)).map((r) => r.ref) : [id];

  /** Blocks landed in the list: what that comes to is core's. A new definition is named in place
   *  first, its branch unfolded to show the draft. */
  const land = (ids: Id[], parent: Id, before?: Id) => {
    const made = drop_of(graph, { ids, onto: "list", parent, ...(before ? { before } : {}) });
    if (!made) return;
    if (made.ask !== "name") { onAct(made.act, made.args); return; }
    const home = made.args["parent"] as Id;
    const row = rows.find((x) => x.of === "block" && x.ref === home);
    if (row && is_shut(row)) fold(row, false);
    set_draft({ parent: home, def: true, extends: made.args["extends"] as Id });
  };

  /** What is in hand at a drop, whichever surface started it. */
  const dropped = (e: React.DragEvent): Id[] => {
    const said = e.dataTransfer?.getData("text/mnd-block");
    return (dragging.length ? [...dragging] : said ? [said] : []).filter((id) => !!graph.blocks[id]);
  };

  /** A block, folder or definition, drafted in place. On a section of definitions the bar names
   *  a definition — beside the one in focus, else in the workspace — or files a folder beside it;
   *  elsewhere a block or folder where you are. */
  const add = (type?: string) => {
    const def = library && !type;
    /** **In the models, add makes a part** of the model in focus, or **a new model** anywhere
     *  else: a package or a definitions folder holds models, never loose blocks. */
    const model = !library && !type && !model_of(graph, under);
    const parent = type === "folder" ? shelf : def ? shelf ?? graph.root
      : model ? (holds_defs(graph, under) ? under : graph.root) : under;
    if (!parent) return;
    // A draft row opens where it goes, its branch unfolded to show it.
    const row = rows.find((r) => r.of === "block" && r.ref === parent && r.at === focus);
    if (row && is_shut(row)) fold(row, false);
    set_draft({ parent, ...(type ? { type } : {}), ...(def ? { def } : {}),
                ...(model ? { def: true, extends: "model" } : {}) });
  };

  /** A part drafted in a definition, or in a part of one, its branch unfolded to show it. */
  const add_part = (parent: Id) => {
    const row = rows.find((r) => r.of === "block" && r.ref === parent && r.at === focus);
    if (row && is_shut(row)) fold(row, false);
    set_draft({ parent, part: true });
  };

  /** A new definition, chosen in the section in focus as a click chooses it, so the tray shows
   *  it: a block's, or of the domain of the one it extends. Left at the offered word, it is
   *  numbered clear of the names taken. */
  const define = (label: string, parent: Id, up?: Id) => {
    let name = label;
    for (let n = 2; label === DEFINITION && name_taken(graph, graph.root, name); n++) {
      name = `${label} ${n}`;
    }
    const id = new_id("def");
    onAct("define", { id, name, domain: up ? domain_of(graph, up) : "block", parent,
                      ...(up ? { extends: up } : {}) });
    chain.onChoose(focus, id);
  };

  /** The draft's slot in the tree, drawn in the rows' own order. */
  const slot = draft ? after(rows, draft.parent, focus) : null;
  const lines: (Row | null)[] = slot ? [...rows.slice(0, slot.index), null,
    ...rows.slice(slot.index)] : rows;
  /** Each block row's colour and count, asked of the host once per row. */
  const looks = useMemo(() => new Map(rows.flatMap((r) => (r.of === "block" && !r.filed
    && props.rowLook ? [[r.id, props.rowLook(r.ref)] as const] : []))), [rows, props.rowLook]);

  /** What the bar's delete would take: a picked block, or the workspace's row in focus. */
  const gone = library ? def : one;
  const drop = gone && graph.blocks[gone] && !frozen(graph, gone) && gone !== graph.root
    ? () => onAct("delete", { ids: [gone] }) : null;

  if (onShow && props.open === false) {
    return (
      <nav className="explorer shut" aria-label="workspace">
        <Rail at="left" name="explorer" tip="open the explorer" onOpen={() => onShow(true)} />
      </nav>
    );
  }

  return (
    /** Everything that is not a row is the workspace, as a drop target. */
    <NamingContext.Provider value={typing}>
    <nav className="explorer" aria-label="workspace"
         style={{ width }}>
      <div className="scroller">
      <div className="bar">
        {onShow ? (
          <button className="shut-panel" title="fold the explorer" aria-label="fold the explorer"
                  aria-expanded onClick={() => onShow(false)}><Icon name="to_left" /></button>
        ) : null}
        {/* The bar is tools only; the workspace names itself in the tree. */}
        {(props.extra || show.filter || show.block || show.folder || show.remove) ? (
          <span className="tools">
            {show.filter ? (
              <button title="filter the workspace — not built yet" disabled>
                <Icon name="menu" />
              </button>
            ) : null}
            {props.extra}
            {show.block ? (
              <button title={library ? "add a definition — what it extends says its kind"
                               : model_of(graph, under) ? `add a block in ${shown_name(graph, under)}`
                               : `add a model in ${shown_name(graph, holds_defs(graph, under)
                                   ? under : graph.root)}`}
                      onClick={() => add()}><Icon name="add_block" /></button>
            ) : null}
            {show.folder ? (
              <button title={shelf ? `add a folder in ${shown_name(graph, shelf)}`
                               : "pick a workspace package, folder or definition to file a folder there"}
                      disabled={!shelf}
                      onClick={() => add("folder")}><Icon name="add_folder" /></button>
            ) : null}
            {/* In the library, a part goes in the definition in focus. */}
            {library ? (
              <button title={part_home ? `add a part in ${shown_name(graph, part_home)}`
                               : "pick a definition to add a part to it"}
                      disabled={!part_home}
                      onClick={() => { if (part_home) add_part(part_home); }}>
                <Icon name="add_block" />
              </button>
            ) : null}
            {show.remove ? (
              <button title={library ? "remove the definition in focus" : "delete what is picked"}
                      disabled={!drop} onClick={() => drop?.()}><Icon name="remove" /></button>
            ) : null}
          </span>
        ) : null}
        {/* A layer a click across every section, set where each section's own fold sits. */}
        {show.fold ? (
          <Fold icon={foldable.length ? "fold_branches" : "unfold_all"}
                tip={foldable.length ? "fold the lowest open layer" : "open every section"}
                onToggle={fold_all} />
        ) : null}
      </div>

        <ul className="tree">
          {lines.map((r) => (!r ? (
            <Draft key="draft" icon={draft?.type === "folder" ? "role_folder"
                                       : modeled ? "role_root" : "role_leaf"}
                   word={modeled ? "model" : draft?.def ? DEFINITION : draft?.type ?? "block"}
                   depth={slot!.depth}
                   onDone={(label) => {
                     set_draft(null);
                     if (label === null || !draft) return;
                     if (draft.def) define(label, draft.parent, draft.extends);
                     else onAct("create", { name: label, parent: draft.parent, type: draft.type,
                                            ...(library && !draft.part ? { tree: "definitions" } : {}) });
                   }} />
          ) : (
            <li key={r.id}
                className={[
                  r.depth ? "" : "top",
                  r.named ? "" : "unnamed",
                  r.of === "block" ? "" : r.of,
                  lights(r) || (whole && r.id === drawn_row)
                    || (r.of === "named" && r.ref === props.holding)
                    || (r.registry && r.registry.pkg === props.registry?.pkg
                        && r.registry.kind === props.registry.kind) ? "picked" : "",
                  holds(r) ? "context" : "",
                  !r.depth && r.at === focus ? "holds" : "",
                  r.via ? "part" : "",
                  r.id === drawn_row ? "open" : "",
                  in_view(r) ? "in-view" : "",
                  /** The layer a drop would join, and where in it. */
                  r.of === "block" && zone && zone !== graph.root && on_path(graph, r.ref, zone) ? "zone" : "",
                  r.of === "block" && r.ref === zone ? "holder" : "",
                  over?.id === r.id && over.where !== "in" ? `to-${over.where}` : "",
                ].filter(Boolean).join(" ")}
                data-mark={r.mark}
                {...(looks.get(r.id)?.tint?.["data-family"]
                  ? { "data-family": looks.get(r.id)!.tint!["data-family"] } : {})}
                style={{ paddingLeft: 8 + r.depth * STEP, ...(looks.get(r.id)?.tint?.style ?? {}) }}
                draggable={naming !== r.id && r.of === "block"}
                onDragStart={(e) => {
                  /** A package carries itself to another place in the packages' order. */
                  if (graph.blocks[r.ref]?.parent === null) {
                    set_moving(r.ref);
                    e.dataTransfer?.setData("text/mnd-package", r.ref);
                    return;
                  }
                  /** A definition carries itself to the drawing. */
                  if (graph.blocks[r.ref]?.def) {
                    e.dataTransfer?.setData("text/mnd-block", r.ref);
                    if (e.dataTransfer) e.dataTransfer.effectAllowed = "move";
                    return;
                  }
                  set_dragging(load(r.ref));
                  /** Dropped on the drawing, a block row becomes a reference. */
                  e.dataTransfer?.setData("text/mnd-block", r.ref);
                  if (e.dataTransfer) e.dataTransfer.effectAllowed = "move";
                }}
                onDragEnd={() => { set_dragging([]); set_moving(null); set_over(null);
                                   set_out(false); }}
                onDragOver={(e) => {
                  /** A package lands only beside another package. */
                  if (moving) {
                    if (graph.blocks[r.ref]?.parent !== null || r.of !== "block") return;
                    e.preventDefault();
                    e.stopPropagation();
                    if (r.ref !== moving) set_over({ id: r.id, ref: r.ref,
                                                     where: seam(e) === "below" ? "below" : "above" });
                    return;
                  }
                  /** Blocks answer only on blocks. */
                  if (r.of !== "block") return;
                  e.preventDefault();
                  /** The row answers, not the panel behind it. */
                  e.stopPropagation();
                  set_out(false);
                  if (!dragging.includes(r.ref)) {
                    set_over({ id: r.id, ref: r.ref, where: where_on(e, r.ref) });
                  }
                }}
                onDrop={(e) => {
                  if (moving) {
                    e.preventDefault();
                    e.stopPropagation();
                    const order = packages(graph).map((p) => p.id).filter((p) => p !== moving);
                    const at = order.indexOf(r.ref) + (seam(e) === "below" ? 1 : 0);
                    if (r.ref !== moving && graph.blocks[r.ref]?.parent === null) {
                      onAct("order_package", { package: moving,
                                               ...(order[at] ? { before: order[at] } : {}) });
                    }
                    set_moving(null);
                    set_over(null);
                    return;
                  }
                  if (r.of !== "block") return;
                  e.preventDefault();
                  e.stopPropagation();
                  const where = where_on(e, r.ref);
                  const ids = dropped(e).filter((id) => id !== r.ref);
                  set_over(null);
                  set_dragging([]);
                  if (!ids.length) return;
                  /** On a row is into it, but a row at its section's cut holds nothing there, so
                   *  that is beside it; between two rows is beside them. */
                  const n = r.at ?? focus;
                  const leaf = r.ref !== chain.roots[n]
                    && at_cut(graph, chain.slices[n]?.cut ?? null, r.ref);
                  const into = where === "in" && !leaf;
                  const parent = into ? r.ref : graph.blocks[r.ref]?.parent ?? graph.root;
                  /** Siblings without the ones being moved, so `before` is never one of them. */
                  const kin = children(graph, parent).filter((b) => !ids.includes(b.id));
                  const next = kin[kin.findIndex((b) => b.id === r.ref) + 1];
                  land(ids, parent, into ? undefined : where === "above" ? r.ref : next?.id);
                }}
                /** A block is clicked as a pick; a header draws its section from above, its mark
                    showing or hiding it; any other row is chosen, or only folds. */
                onClick={(e) => {
                  if (r.of === "block") { clicked(e, r); return; }
                  if (r.of === "named") { props.onNamed?.(r.ref); return; }
                  /** A package's group of types or tags opens its registry; its mark folds. */
                  if (r.registry) { props.onRegistry?.(r.registry); return; }
                  if (r.of === "group" || r.at === undefined) { fold(r, !is_shut(r)); return; }
                  if (!r.depth) { props.onSection?.(r.at); return; }
                  choose(r);
                }}
                onContextMenu={(e) => {
                  if (r.of !== "block") return;
                  e.preventDefault();
                  if (!picked.includes(r.ref)) choose(r);
                  set_menu({ x: e.clientX, y: e.clientY, id: r.ref });
                }}
                onDoubleClick={() => { if (r.of === "block") opening(r); }}>
              {/* One line per indent column, hung under the mark of the row it belongs to. */}
              {r.guides.map((more, i) => {
                const tick = i === r.depth - 1;
                return more || tick ? (
                  <i key={i} aria-hidden className={["guide", tick ? "tick" : "",
                                                     more ? "" : "stop"].filter(Boolean).join(" ")}
                     style={{ left: GUIDE + i * STEP }} />
                ) : null;
              })}
              {/* An open branch joins its own guide line. */}
              {r.kids && !is_shut(r) ? (
                <i aria-hidden className="guide down" style={{ left: GUIDE + r.depth * STEP }} />
              ) : null}

              <span className={["mark", r.mark,
                                r.kids ? (is_shut(r) ? "shut" : "on") : ""]
                       .filter(Boolean).join(" ")}
                    title={r.kids ? (is_shut(r) ? `open · ${r.kids} inside` : "fold")
                      : undefined}
                    onClick={(e) => { e.stopPropagation();
                                      if (r.kids) fold(r, !is_shut(r)); }}>
                {/* A row that holds blocks lights its icon, as a card does; a fill would blot a
                    drawn mark like a pilcrow. */}
                {looks.get(r.id)?.swatch ? <Swatch {...looks.get(r.id)!.swatch!} />
                  : <Icon name={r.icon ?? mark_icon(r.mark)} size={MARK_SIZE} />}
              </span>
              {r.of === "pack"
                ? <span className="label">{r.label}</span>
                : <Name id={r.id} className="label" text={r.label} />}
              {r.alias ? <span className="alias">{r.alias}</span> : null}
              {looks.get(r.id)?.count
                ? <span className="count">{looks.get(r.id)!.count}</span> : null}
              {r.of === "block" && props.shown && graph.blocks[r.ref]?.parent === null ? (
                <button className={`show${props.shown(r.ref) ? "" : " off"}`}
                        title={props.shown(r.ref) ? "shown on the maps — hide it"
                          : "hidden from the maps — show it"}
                        onClick={(e) => { e.stopPropagation();
                                          props.onShown?.(r.ref, !props.shown!(r.ref)); }}>
                  <Icon name={props.shown(r.ref) ? "show" : "hide"} size={MARK_SIZE} />
                </button>
              ) : null}
              {r.via ? (
                <span className="from"
                      title={`from ${shown_name(graph, graph.blocks[r.via]?.type ?? r.via)}`}>
                  <Icon name="role_reference" size={MARK_SIZE - 2} />
                </span>
              ) : null}
              {r.depth ? null : (
                <Fold icon={open_in(r).length ? "fold_all" : "unfold_all"}
                      tip={open_in(r).length ? "fold this section's branches"
                        : "open this section's branches"}
                      onToggle={() => fold_branches(r)} />
              )}
            </li>
          )))}
          <li className={`floor${out ? " out" : ""}`}
              onClick={() => onPick([])}
              onContextMenu={(e) => { e.preventDefault(); onPick([]);
                                      set_menu({ x: e.clientX, y: e.clientY }); }}
              onDragOver={(e) => {
                e.preventDefault();
                e.stopPropagation();
                set_over(null);
                set_out(true);
              }}
              onDragLeave={() => set_out(false)}
              onDrop={(e) => {
                e.preventDefault();
                e.stopPropagation();
                const ids = dropped(e);
                set_out(false);
                set_dragging([]);
                land(ids, open ?? graph.root);
              }} />
        </ul>
      </div>

      {/* Drag the edge to resize the panel. */}
      <div className="grip" role="separator" aria-orientation="vertical"
           aria-label="how wide the explorer is"
           onPointerDown={(e) => { grip.current = { x: e.clientX, w: width };
                                   e.currentTarget.setPointerCapture(e.pointerId); }}
           onPointerMove={(e) => {
             if (!grip.current) return;
             const want = grip.current.w + e.clientX - grip.current.x;
             const most = Math.max(WIDTH.least, WIDTH.most(window.innerWidth));
             set_width(Math.min(most, Math.max(WIDTH.least, want)));
           }}
           onPointerUp={() => { grip.current = null; }}
           onPointerCancel={() => { grip.current = null; }} />

      {menu && offered ? (
        <Menu ctx={{ graph, layer: open, picked: [...picked] }} at={menu}
              lead={menu_def ? { label: "open",
                                 go: () => onOpen?.({ at: library_at, id: menu_def }) } : null}
              onAct={onAct} onShut={() => set_menu(null)} />
      ) : null}
    </nav>
    </NamingContext.Provider>
  );
}

/** What a block sits under, itself apart: its holders, and the head of each group it is in. */
function holders(graph: Graph, id: Id): Set<Id> {
  const out = new Set<Id>();
  for (let at = graph.blocks[id]?.parent; at && !out.has(at); at = graph.blocks[at]?.parent) out.add(at);
  return out;
}

/** Whether an ancestor of this block is that one. */
function on_path(graph: Graph, id: Id, ancestor: Id): boolean {
  let at: Id | null = id;
  const seen = new Set<Id>();
  while (at && !seen.has(at)) {
    if (at === ancestor) return true;
    seen.add(at);
    at = graph.blocks[at]?.parent ?? null;
  }
  return false;
}
