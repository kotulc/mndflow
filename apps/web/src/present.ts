/** **Playing a presentation** (docs/presentations.md): where the reader is (core `Play`), the
 *  steps shown one a `pace`, the keys, and *into* and out. mndmap's player draws it (`Played`);
 *  the host reads its answers; core says what a presentation is. */

import { useEffect, useState } from "react";
import { pace_of, play_at, play_into, play_next, play_out, play_prev, play_start,
         presentations_of, stop_of, used_model, type Graph, type Id,
         type Play } from "@mnd/core";

/** Where the reader's own pace is kept: their setting, over the file's, while it plays. */
const PACE_KEY = "mnd.pace";

/** How long a stop holds once all its steps are shown, at least, in seconds. */
const HOLD = 2.5;

/** The pace the reader set, if any, read safely. */
function remembered(): number | undefined {
  try {
    const said = localStorage.getItem(PACE_KEY);
    return said === null ? undefined : Number(said);
  } catch { return undefined; }
}

/** What playing hands the host: the state, the layer it was started on, and the controls. */
export type Presenting = ReturnType<typeof usePresent>;

/** **A presentation played** on the layer `layer`: its state, kept here, and the moves on it. */
export function usePresent(graph: Graph, layer: Id | null) {
  const [play, set_play] = useState<Play | null>(null);
  /** The layers the presentations entered are drawn on, outermost first: a use for each *into*. */
  const [where, set_where] = useState<Id[]>([]);
  const [pace, set_pace_state] = useState<number | undefined>(remembered);
  /** **Paused** (2026-11-21): nothing moves on its own; next and previous still step. */
  const [paused, set_paused] = useState(false);
  const now = play ? stop_of(graph, play) : null;
  const stop = now?.stop ?? null;
  const steps = stop?.steps ?? [];
  const home = where[where.length - 1] ?? null;

  /** **Played through, as a video is** (the user, 2026-11-21): steps build at the pace; once a
   *  stop's are all shown it holds, then goes on — into the stop's sub presentation where it
   *  leads into one, else the next stop — and at the very end it pauses. Paused, or at `0`
   *  pace, nothing moves on its own. */
  const seconds = play ? pace_of(graph, play, pace) : 0;
  const last = !!play && !!now && play.stop === now.presentation.stops.length - 1
    && !play.stack.length;
  useEffect(() => {
    if (!play || !stop || paused || seconds <= 0) return;
    if (play.shown < steps.length) {
      const wait = setTimeout(() => set_play((p) => (p ? { ...p, shown: p.shown + 1 } : p)),
                              (play.shown ? seconds : 0.6 + 1.1) * 1000);
      return () => clearTimeout(wait);
    }
    /** Come back out of its sub presentation (every step shown past its count), a stop goes
     *  on rather than in again. */
    const back = play.shown > steps.length;
    if (last && (!stop.into || back)) { set_paused(true); return; }
    const wait = setTimeout(() => (stop.into && !back ? into() : next()),
                            Math.max(HOLD, seconds) * 1000);
    return () => clearTimeout(wait);
  }, [play, stop, steps.length, seconds, paused, last]);

  /** A model's presentation started on the layer drawing its overview, at its first stop or
   *  the one asked for. */
  const start = (at: number, from = 0) => {
    const model = layer ? used_model(graph, layer) : null;
    if (!model || !layer || !presentations_of(graph, model)[at]) return;
    set_where([layer]);
    set_paused(false);
    set_play(play_at(play_start(model, at), from));
  };
  const stop_playing = () => { set_play(null); set_where([]); set_paused(false); };
  /** Play and pause, one control: played again from its end, it starts over. */
  const toggle = () => {
    if (paused && last && play && play.shown >= steps.length) {
      set_play((p) => (p ? play_at(p, 0) : p));
    }
    set_paused((x) => !x);
  };
  const next = () => set_play((p) => {
    if (!p) return p;
    const n = play_next(graph, p);
    if (n.stack.length < p.stack.length) set_where((w) => w.slice(0, n.stack.length + 1));
    return n;
  });
  const prev = () => set_play((p) => (p ? play_prev(p) : p));
  const go = (at: number) => set_play((p) => (p ? play_at(p, at) : p));
  /** **Where the embedded player moved itself** (its keys, a tile picked): the stop and the steps
   *  shown. An echo of where it already is changes nothing, so a stop come back out of (every
   *  step shown past its count) is not read as one to enter again. */
  const place = (at: number, shown: number) => set_play((p) => {
    if (!p) return p;
    const steps = stop_of(graph, { ...p, stop: at })?.stop.steps?.length ?? 0;
    if (p.stop === at && Math.min(p.shown, steps) === shown) return p;
    return { ...p, stop: at, shown, dive: null };
  });
  const into = () => {
    if (!play || !stop?.into) return;
    const n = play_into(graph, play);
    if (n === play) return;
    set_where((w) => [...w, stop.at]);
    set_play(n);
  };
  const out = () => {
    if (!play?.stack.length) return;
    set_where((w) => w.slice(0, -1));
    set_play(play_out(play));
  };
  const set_pace = (s: number) => {
    set_pace_state(s);
    try { localStorage.setItem(PACE_KEY, String(s)); } catch { /* kept for this sitting */ }
  };

  /** **Keys while playing**: next on the right arrow or space, the previous stop on the left,
   *  Escape stops. Taken before the player's own, so one side moves. */
  useEffect(() => {
    if (!play) return;
    const key = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement | null;
      if (["INPUT", "TEXTAREA", "SELECT"].includes(el?.tagName ?? "")) return;
      const done = () => { e.preventDefault(); e.stopPropagation(); };
      if (e.key === " ") { done(); toggle(); }
      else if (e.key === "ArrowRight") { done(); next(); }
      else if (e.key === "ArrowLeft") { done(); prev(); }
      else if (e.key === "Escape") { done(); stop_playing(); }
    };
    window.addEventListener("keydown", key, true);
    return () => window.removeEventListener("keydown", key, true);
  }, [play, paused, last, steps.length]);

  return { play, stop, presentation: now?.presentation ?? null, home, pace: seconds, paused,
           start, stop_playing, toggle, next, prev, go, place, into, out, set_pace };
}

/** **What the tray is about while playing** (the user, 2026-11-22): the block the step just
 *  shown lands on or marks, else the diagram the stop shows, else its block. */
export function current_of(graph: Graph, p: Presenting): Id | null {
  const { play, stop } = p;
  if (!play || !stop) return null;
  const last = (stop.steps ?? [])[Math.min(play.shown, stop.steps?.length ?? 0) - 1];
  const e = last?.relation ? graph.edges[last.relation] : undefined;
  return e?.to ?? last?.mark ?? stop.show ?? stop.at;
}
