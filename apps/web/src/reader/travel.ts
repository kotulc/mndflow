/** **From one drawing to the next, without a cut.** The drawing left is kept as a copy until the next is laid out, then both
 *  move as one:
 *
 *  | Going | Moves |
 *  |---|---|
 *  | into a card, or out to what holds it | One zoom: the card grows into the drawing of its inside, or that shrinks back into it |
 *  | to another view, or a card beside | The cards both have glide to their new places, and the rest fades |
 *  | anywhere else | The one fades into the other |
 *
 *  A scene is an element holding one drawing, whose `data-inside` is the card it is of; what it draws has a `data-id`. */

const LONG = 480;
const SHORT = 220;
const STEPS = 30;
const GHOST = "rd-ghost";
const PLATE = "rd-plate";

type Rect = { x: number; y: number; w: number; h: number };
const rect = (e: Element): Rect => { const r = e.getBoundingClientRect(); return { x: r.x, y: r.y, w: r.width, h: r.height }; };
const still = () => !Element.prototype.animate || matchMedia("(prefers-reduced-motion: reduce)").matches;

const nodes = (scene: Element) => Array.from(scene.querySelectorAll<HTMLElement>(".react-flow__node[data-id], .rd-tile[data-id]")).filter((n) => n.dataset.id !== ":frame");
const node = (scene: Element, id: string) => nodes(scene).find((n) => n.dataset.id === id);

/** The whole drawing: the frame round it, the map, or else all its cards. */
function whole(scene: Element): Rect | undefined {
  const round = scene.querySelector('[data-id=":frame"], .rd-map');
  if (round) return rect(round);
  const all = nodes(scene).map(rect);
  if (!all.length) return undefined;
  const [x, y] = [Math.min(...all.map((r) => r.x)), Math.min(...all.map((r) => r.y))];
  return { x, y, w: Math.max(...all.map((r) => r.x + r.w)) - x, h: Math.max(...all.map((r) => r.y + r.h)) - y };
}

/** Slow to leave and slower to arrive. */
const eased = (t: number) => { const u = t ** .85; return u * u * u * (u * (6 * u - 15) + 10); };

/** Keyframes that start where `b` lies over `a` and end in place (`back`: the other way), about the one point that stays
 *  put, so that it reads as a zoom and not as a slide. `at`: the corner the element is moved from. */
function zoom(a: Rect, b: Rect, at: Rect, back: boolean): Keyframe[] {
  const s = Math.max(.02, Math.min(a.w / b.w, a.h / b.h));
  const [ca, cb] = [[a.x + a.w / 2, a.y + a.h / 2], [b.x + b.w / 2, b.y + b.h / 2]] as const;
  return Array.from({ length: STEPS + 1 }, (_, i) => {
    const e = eased(i / STEPS);
    const k = s ** (back ? -e : 1 - e);
    const move = (n: 0 | 1, o: number) => {
      if (Math.abs(s - 1) < .04) return (ca[n] - cb[n]) * (back ? -e : 1 - e) + (o - cb[n]) * (k - 1);
      const p = (ca[n] - s * cb[n]) / (1 - s);
      return (p - o) * (1 - k);
    };
    return { transform: `translate(${move(0, at.x)}px, ${move(1, at.y)}px) scale(${k})` };
  });
}

/** The card itself on its way from `a` to `b`: a plain block that is there throughout, while what is on it changes. `ends`:
 *  whether a frame or a card stands in its place once it is there. */
function block(scene: HTMLElement, a: Rect, b: Rect, at: Rect, ink: string, ends: boolean): { plate: HTMLElement; frames: Keyframe[] } {
  const plate = document.createElement("div");
  plate.className = PLATE;
  plate.style.setProperty("--rd-id", ink);
  scene.before(plate);
  const between = (p: number, q: number, e: number) => p ** (1 - e) * q ** e;
  const s = Math.max(.02, Math.min(a.w / b.w, a.h / b.h));
  const [ca, cb] = [[a.x + a.w / 2, a.y + a.h / 2], [b.x + b.w / 2, b.y + b.h / 2]] as const;
  return { plate, frames: Array.from({ length: STEPS + 1 }, (_, i) => {
    const e = eased(i / STEPS), k = s ** (1 - e);
    const [w, h] = [between(a.w, b.w, e), between(a.h, b.h, e)];
    // Its middle keeps to the zoom's own way
    const way = (n: 0 | 1) => Math.abs(s - 1) < .04 ? cb[n] + (ca[n] - cb[n]) * (1 - e) : (() => { const p = (ca[n] - s * cb[n]) / (1 - s); return p + k * (cb[n] - p); })();
    return { left: `${way(0) - w / 2 - at.x}px`, top: `${way(1) - h / 2 - at.y}px`, width: `${w}px`, height: `${h}px`, opacity: ends ? 1 : Math.min(1, 3 * (1 - i / STEPS)) };
  }) };
}

/** Keeps a copy of the scene as it is, over the empty place it leaves. */
export function leave(scene: HTMLElement | null): void {
  if (!scene) return;
  if (still()) { scene.style.opacity = "0"; return; }
  const held = scene.parentElement!.querySelector(`.${GHOST}`);
  // Left before it was there: what was last seen stays
  if (scene.style.opacity === "0") return;
  for (const e of [held, scene.parentElement!.querySelector(`.${PLATE}`)]) e?.remove();
  for (const a of scene.getAnimations({ subtree: true })) if (a.id === GHOST) a.cancel();
  const ghost = scene.cloneNode(true) as HTMLElement;
  ghost.classList.add(GHOST);
  ghost.setAttribute("aria-hidden", "true");
  ghost.setAttribute("inert", "");
  scene.after(ghost);
  scene.style.opacity = "0";
}

/** The next drawing is there: on to it from the copy of the last. `up` is what holds a card. */
export function arrive(scene: HTMLElement | null, up: (id: string) => string | undefined): void {
  if (!scene || scene.style.opacity !== "0") return;
  scene.style.opacity = "";
  const ghost = scene.parentElement!.querySelector<HTMLElement>(`.${GHOST}`);
  if (still()) { ghost?.remove(); return; }
  const play = (e: Element, frames: Keyframe[], duration: number, more: KeyframeAnimationOptions = {}) => e.animate(frames, { duration, easing: "linear", fill: "backwards", id: GHOST, ...more });
  if (!ghost) { play(scene, [{ opacity: 0 }, { opacity: 1 }], SHORT, { easing: "ease-out" }); return; }
  const done = (a: Animation) => { const gone = () => ghost.remove(); a.finished.then(gone, gone); };

  const [from, to] = [ghost.dataset["inside"], scene.dataset["inside"]];
  /** The nearest card holding `id`, or itself, that is drawn beside others in `there`. */
  const seen = (there: Element, id?: string) => { for (let at = id; at; at = up(at)) { const n = node(there, at); if (n) return n; } return undefined; };
  const same = from === to;
  const [into, out] = same ? [] : [seen(ghost, to), seen(scene, from)];
  // One of the two draws the card itself among others: then the cards both have say more than a zoom
  const [a, b] = into && !(to && node(scene, to)) ? [rect(into), whole(scene)] : out && !(from && node(ghost, from)) ? [whole(ghost), rect(out)] : [];
  if (a && b && a.w && b.w) {
    const at = rect(scene);
    const all = { fill: "both" } as const;
    for (const e of [scene, ghost]) e.style.transformOrigin = "0 0";
    const card = (into ?? out)!;
    const { plate, frames } = block(scene, a, b, at, getComputedStyle(card.firstElementChild ?? card).getPropertyValue("--rd-id"), !into || !!scene.querySelector('[data-id=":frame"]'));
    const gone = () => plate.remove();
    play(plate, frames, LONG, all).finished.then(gone, gone);
    play(scene, zoom(a, b, at, false), LONG);
    play(scene, [{ opacity: 0 }, { opacity: 0, offset: .28 }, { opacity: 1, offset: .7 }, { opacity: 1 }], LONG);
    play(ghost, zoom(a, b, at, true), LONG, all);
    done(play(ghost, [{ opacity: 1 }, { opacity: 1, offset: .12 }, { opacity: 0, offset: .55 }, { opacity: 0 }], LONG, all));
    return;
  }

  const old = new Map(nodes(ghost).map((n) => [n.dataset["id"]!, n]));
  const shared = nodes(scene).filter((n) => old.has(n.dataset["id"]!) && n.classList.contains("react-flow__node"));
  if (!shared.length || !old.size) {
    play(scene, [{ opacity: 0 }, { opacity: 1 }], SHORT, { delay: SHORT / 3, easing: "ease-out" });
    done(play(ghost, [{ opacity: 1 }, { opacity: 0 }], SHORT, { fill: "both", easing: "ease-in" }));
    return;
  }
  // By the drawing's own measure, which its zoom scales
  const drawn = scene.querySelector(".react-flow__viewport")!;
  const per = new DOMMatrixReadOnly(getComputedStyle(drawn).transform).a || 1;
  ghost.style.zIndex = "0";
  const moved = new Set<Element>(shared);
  for (const n of shared) {
    const was = old.get(n.dataset["id"]!)!;
    const [p, q] = [rect(was), rect(n)];
    was.style.visibility = "hidden";
    const card = n.firstElementChild!;
    play(card, Array.from({ length: STEPS + 1 }, (_, i) => { const e = 1 - eased(i / STEPS), k = 1 + (p.w / q.w - 1) * e;
      return { transformOrigin: "0 0", transform: `translate(${(p.x - q.x) * e / per}px, ${(p.y - q.y) * e / per}px) scale(${k})` }; }), LONG);
  }
  for (const e of Array.from(scene.querySelectorAll(".react-flow__node, .react-flow__edge, .rd-name"))) if (!moved.has(e)) play(e, [{ opacity: 0 }, { opacity: 1 }], SHORT, { delay: LONG - SHORT, easing: "ease-out" });
  done(play(ghost, [{ opacity: 1 }, { opacity: 0 }], SHORT, { fill: "both", easing: "ease-out" }));
}
