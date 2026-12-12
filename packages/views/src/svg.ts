/** A Scene as one standalone SVG. */

import { HEAD_SHAPES } from "@mnd/glyphs";
import { box_of, extent, heads, type BoxNode, type LineEdge, type Scene } from "./scene";
import { avoided_run, routes_of } from "./avoid";
import { end_of } from "./ends";
import { drawn, name_box, route } from "./route";

/** How the drawing is dressed. Every one of these has a default that works. */
export type Paper = {
  /** The accessible name. Defaults to what the layer is called. */
  title?: string;
  /** Replaces the default stylesheet outright. */
  style?: string;
  /** Room around the drawing. */
  pad?: number;
  /** Prefix for generated ids, so drawings on one page do not collide. */
  id?: string;
};

const PAD = 24;

/** The default stylesheet. */
export const SHEET = `
svg.scene {
  --ground: var(--s-neutral-ground, oklch(0.958 0.008 232));
  --fill: var(--s-neutral-fill, oklch(0.985 0.009 232));
  --line: var(--s-neutral-line, oklch(0.800 0.014 232));
  --stroke: var(--s-neutral-stroke, oklch(0.620 0.016 232));
  --dim: var(--s-neutral-dim, oklch(0.495 0.018 232));
  --ink: var(--s-neutral-ink, oklch(0.265 0.026 232));
  --lead-fill: var(--s-primary-fill, oklch(0.985 0.025 235));
  --lead: var(--s-primary-edge, oklch(0.500 0.140 235));
  --faint-fill: var(--s-muted-fill, oklch(0.985 0.005 232));
  --faint-line: var(--s-muted-line, oklch(0.800 0.008 232));
  --faint: var(--s-muted-dim, oklch(0.495 0.010 232));
  --away: var(--s-away-stroke, oklch(0.420 0.060 286));
  --away-dim: var(--s-away-line, oklch(0.335 0.053 286));
  --wrong: var(--s-error-edge, oklch(0.500 0.180 25));
  --note: var(--s-note-dim, oklch(0.495 0.029 78));
  --note-dim: var(--s-note-stroke, oklch(0.620 0.040 78));
  --face: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
  background: var(--mnd-ground, var(--ground));
}
svg.scene a { cursor: pointer; }
svg.scene a:hover rect { stroke: var(--lead); stroke-width: 2; }
svg.scene .frame rect { fill: none; stroke: var(--stroke); stroke-width: 1; }
svg.scene .frame text {
  fill: var(--dim); font: 11px var(--face); dominant-baseline: middle;
  paint-order: stroke; stroke: var(--mnd-ground, var(--ground)); stroke-width: 6px;
  stroke-linejoin: round;
}
svg.scene .card rect { fill: var(--fill); stroke: var(--line); stroke-width: 1; }
svg.scene .card text { fill: var(--ink); font: 12px var(--face); }
svg.scene .card.container rect { fill: var(--lead-fill); stroke: var(--lead); }
svg.scene .card.reference rect {
  fill: var(--away); fill-opacity: 0.06; stroke: var(--away);
}
svg.scene .card.reference text { fill: var(--away); }
svg.scene .card.missing rect { stroke: var(--wrong); }
svg.scene .card.missing text { fill: var(--wrong); }
svg.scene .card.note rect {
  fill: var(--note); fill-opacity: 0.10; stroke: var(--note-dim);
}
svg.scene .card.note text { fill: var(--note-dim); }
svg.scene .card.group rect {
  fill: var(--faint-fill); fill-opacity: 0.4; stroke: var(--faint-line);
  stroke-dasharray: 6 4;
}
svg.scene .card.group text { fill: var(--faint); dominant-baseline: hanging; }
svg.scene .card.interface rect {
  fill: var(--mnd-ground, var(--ground)); stroke: var(--stroke); stroke-width: 1.5;
}
svg.scene .card.interface.in rect { fill: var(--lead); }
svg.scene .card.interface.out rect { fill: none; }
svg.scene .card.interface.in.out rect { fill: var(--lead-fill); }
svg.scene .card.header rect { fill: var(--faint-fill); stroke: var(--faint-line); }
svg.scene .card.header text { fill: var(--faint); font-size: 11px; }
svg.scene .card.cell rect { fill: none; stroke: var(--faint-line); stroke-width: 0.5; }
svg.scene .card.cell text { fill: var(--dim); font-size: 11px; }
svg.scene .card.cell.filled rect { fill: var(--lead-fill); stroke: var(--lead); stroke-width: 1; }
svg.scene .card.cell.filled text { fill: var(--lead); }
svg.scene .route path { fill: none; stroke: var(--stroke); stroke-width: 1.5; }
svg.scene .route .head { fill: var(--stroke); }
svg.scene .route text { fill: var(--dim); font: 10px var(--face); }
svg.scene .head.open { fill: none; stroke: currentColor; stroke-width: 1.4; }
svg.scene .route.tie path {
  stroke: var(--note-dim); stroke-dasharray: 0 4; stroke-linecap: round;
  stroke-width: 1.5; opacity: 0.75;
}
svg.scene .route.tie .head { fill: var(--note-dim); }
`.trim();

/** The whole scene, as one SVG document. */
export function draw_svg(scene: Scene, paper: Paper = {}): string {
  const pad = paper.pad ?? PAD;
  const key = paper.id ?? "mnd";
  const seen = extent(scene);
  const w = Math.max(seen.w, 200) + pad * 2;
  const h = Math.max(seen.h, 200) + pad * 2;
  const name = paper.title ?? scene.frame?.label ?? scene.trail.at(-1)?.label ?? "diagram";

  const parts = [
    `<svg xmlns="http://www.w3.org/2000/svg" class="scene" role="img"`
    + ` viewBox="${round(-w / 2)} ${round(-h / 2)} ${round(w)} ${round(h)}"`
    + ` width="${round(w)}" height="${round(h)}"`
    + ` preserveAspectRatio="xMidYMid meet" aria-label="${esc(name)}">`,
    `<title>${esc(name)}</title>`,
    `<style>${paper.style ?? SHEET}</style>`,
    `<defs>${markers(key)}</defs>`,
  ];

  if (scene.frame) {
    const f = scene.frame;
    parts.push(`<g class="frame"><rect x="${round(f.x)}" y="${round(f.y)}"`
      + ` width="${round(f.w)}" height="${round(f.h)}" rx="3" />`
      + `<text x="${round(f.x + 12)}" y="${round(f.y)}">${esc(f.label)}</text></g>`);
  }

  const runs = routes_of(scene);
  for (const e of scene.edges) parts.push(line(e, scene, runs, key));
  scene.nodes.forEach((n, i) => parts.push(card(n, `${key}-clip-${i}`)));

  parts.push(`</svg>`);
  return parts.join("\n") + "\n";
}

/** One card; a linked box is wrapped, not restyled. */
function card(node: BoxNode, clip: string): string {
  const d = node.data;
  const at = box_of(node);
  const shape = `<rect x="${round(at.x)}" y="${round(at.y)}"`
    + ` width="${round(at.w)}" height="${round(at.h)}" rx="3" />`;
  const drawn = `<g class="${["card", ...d.marks].join(" ")}"`
    + (d.def ? ` data-def="${esc(d.def)}"` : "") + `>`
    + shape + `<title>${esc(d.label)}</title>`
    + (d.on ? `` : label(node, clip)) + `</g>`;
  return d.link ? `<a href="${esc(d.link)}">${drawn}</a>` : drawn;
}

/** A name too long for its card is clipped. */
function label(node: BoxNode, clip: string): string {
  const d = node.data;
  if (!d.label) return ``;
  const box = box_of(node);
  const x = box.x + box.w / 2;
  const y = box.y + box.h / 2;
  return `<clipPath id="${clip}"><rect x="${round(box.x)}" y="${round(box.y)}"`
    + ` width="${round(box.w)}" height="${round(box.h)}" /></clipPath>`
    + `<text x="${round(x)}" y="${round(y)}" dominant-baseline="central"`
    + ` text-anchor="middle" clip-path="url(#${clip})">${esc(d.label)}</text>`;
}

/** **One line laid out as the canvas lays it**: its run (given, routed by libavoid, else the
 *  plain route), its name as drawn, and the box the name sits in, beside the stroke and clear of
 *  the cards (`name_box`). Null where an end is not drawn. Shared by the SVG and the deck. */
export function laid_line(edge: LineEdge, scene: Scene,
                          runs: ReadonlyMap<string, { x: number; y: number }[]>)
    : { run: { x: number; y: number }[]; middle: string;
        box: { x: number; y: number; w: number; h: number } } | null {
  const a = end_of(edge, "from", scene.nodes, scene.perches, scene.frame);
  const b = end_of(edge, "to", scene.nodes, scene.perches, scene.frame);
  if (!a || !b || edge.hidden) return null;
  const cards = scene.nodes.filter((n) => n.type === "card" || n.type === "note").map(box_of);
  const routed = avoided_run(runs.get(edge.id), a, b);
  const given = edge.data?.points;
  const run = given && given.length > 1 ? [...given]
    : routed ?? route(a, a.face, b, b.face, edge.data?.fan, edge.data?.module === "tie", cards);
  const data = edge.data;
  /** The name, the handle where the line asked for one, and how many it stands for. */
  const middle = [String(edge.label ?? ""), data?.alias ?? "", data?.times ? `×${data.times}` : ""]
    .filter(Boolean).join(" ");
  const box = name_box(run, middle.length, given && given.length > 1 || routed ? undefined
    : data?.fan, data?.level, cards);
  return { run, middle, box };
}

/** One line, routed the same way the canvas routes it. */
function line(edge: LineEdge, scene: Scene, runs: ReadonlyMap<string, { x: number; y: number }[]>,
              key: string): string {
  const laid = laid_line(edge, scene, runs);
  if (!laid) return ``;
  const { run, middle, box } = laid;
  const data = edge.data;
  const end = heads(data);
  const at = { x: box.x + box.w / 2, y: box.y + box.h / 2 + 4, anchor: "middle" };
  return `<g class="route ${data?.module ?? "line"}"><path d="${drawn(run, 6)}"`
    + (end.from === "none" ? `` : ` marker-start="url(#${key}-${end.from})"`)
    + (end.to === "none" ? `` : ` marker-end="url(#${key}-${end.to})"`) + ` />`
    + (middle
        ? `<text x="${round(at.x)}" y="${round(at.y)}" text-anchor="${at.anchor}">`
          + `${esc(middle)}</text>`
        : ``)
    + `</g>`;
}

/** Every head a run may draw, as markers. */
function markers(key: string): string {
  return HEAD_SHAPES.map(({ name, ...head }) =>
    `<marker id="${key}-${name}" viewBox="0 0 10 10" refX="9" refY="5"`
    + ` markerWidth="6" markerHeight="6" orient="auto-start-reverse">`
    + `<path d="${head.d}" class="${head.open ? "head open" : "head"}" /></marker>`
  ).join("");
}

/** Coordinates to the tenth. */
function round(n: number): string {
  return String(Math.round(n * 10) / 10);
}

/** Braces are escaped along with the markup characters. */
function esc(text: string): string {
  return text.replace(/[<>&"'{}]/g, (c) =>
    ({ "<": "&lt;", ">": "&gt;", "&": "&amp;", '"': "&quot;", "'": "&apos;",
       "{": "&#123;", "}": "&#125;" })[c]!);
}
