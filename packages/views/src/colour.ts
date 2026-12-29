/** **Cards coloured by their layer's colormap** (docs/colormaps.md): a card's tags, kind and
 *  folder as paths, read by `@mnd/glyphs` `resolve` against the colormap its layer names, so every
 *  card of a diagram, and the deck written from it, is coloured by one rule set. */

import { BASE_PACKAGE, chain_of, colormap_of, def_at, is_built_in_colormap, layer_of, package_of,
         packages, path, setting_of, shown_name, tag_path, tags_of, type Graph, type Id } from "@mnd/core";
import { hue_of, is_status, problems, resolve, status_of, type Subject } from "@mnd/glyphs";
import type { Look } from "./look";


/** What a card offers a colormap: its tags' paths, its kind's path, its folder's. */
export function subject_of(graph: Graph, id: Id): Subject {
  const type = graph.blocks[id]?.type;
  const tags = tags_of(graph, id).map((t) => tag_path(graph, t)).filter(Boolean);
  const folder = path(graph, id).slice(0, -1).map((b) => shown_name(graph, b.id)).join("/");
  return { tags, ...(type ? { kind: kind_path(graph, type) } : {}), folder };
}

/** **A kind's path**: the names of the definitions it extends, outermost first, past the base
 *  package's (`service/api gateway`); a base kind its own name (`decision`). */
function kind_path(graph: Graph, type: Id): string {
  const own = chain_of(graph, type).filter((d) => package_of(graph, d.id) !== BASE_PACKAGE)
    .reverse().map((d) => d.name);
  return own.length ? own.join("/") : def_at(graph, type)?.name ?? "";
}

/** **A look coloured by its layer's colormap**: the first colour rule the card matches gives its
 *  hue, its identity and its legend row, and the first status rule its status; with no colour
 *  rule, the colormap's fallback — the look its kind gives, keyed by its kind's word after the
 *  rules, so no colour shows unnamed — or none. `kind`, the default, leaves every look as it is:
 *  each card says its kind. A card's own `card.status` stands over a rule's. */
export function mapped(graph: Graph, id: Id, look: Look): Look {
  const said = coloured(graph, id, look);
  const own = setting_of(graph, id, "card")["status"];
  return is_status(own) ? { ...said, status: { is: own, name: own, at: 0 } } : said;
}

function coloured(graph: Graph, id: Id, look: Look): Look {
  const at = layer_of(graph, id);
  const map = at ? colormap_of(graph, at) : "kind";
  if (map === "kind") return look;
  if (map === "none") return uncoloured(look);
  const subject = subject_of(graph, id);
  const stood = status_of(map, subject);
  const status = stood ? { status: { is: stood.status, name: stood.rule.name ?? stood.rule.match,
                                     at: map.rules.indexOf(stood.rule) } } : {};
  const hit = resolve(map, subject);
  if (!hit) {
    return { ...(map.fallback === "none" ? uncoloured(look) : keyed(look, map.rules.length)),
             ...status };
  }
  return { ...look, hue: hue_of(hit.paint),
           ...("colour" in hit.paint ? { colour: hit.paint.colour } : {}),
           legend: { name: hit.rule.name ?? hit.rule.match, at: map.rules.indexOf(hit.rule) },
           ...status };
}

/** **A tag's colour on a card**, where the card's layer is coloured by tag: the hue of the rule
 *  the tag alone matches, so the pill and the card it explains say the same; none otherwise, and
 *  the tag wears its own. */
export function tag_hue(graph: Graph, id: Id, tag: Id): number | undefined {
  const at = layer_of(graph, id);
  const map = at ? colormap_of(graph, at) : "kind";
  if (typeof map === "string" || map.by !== "tag") return undefined;
  const hit = resolve(map, { tags: [tag_path(graph, tag)] });
  return hit ? hue_of(hit.paint) : undefined;
}

/** A kind's look keyed by its word, where it shows a colour: a hue, or a family not in ink. */
function keyed(look: Look, at: number): Look {
  const coloured = look.hue !== undefined || !["neutral", "muted"].includes(look.family);
  return look.kind && coloured ? { ...look, legend: { name: look.kind, at, kind: true } } : look;
}

/** A look in ink alone: the neutral family, no hue. */
function uncoloured(look: Look): Look {
  const { hue: _h, colour: _c, legend: _l, ...rest } = look;
  return { ...rest, family: "neutral" };
}

/** **What is wrong with a graph's colormaps**: each package's rules that paint nothing, and a
 *  colormap named by a package that no package defines. */
export function colormap_notes(graph: Graph): string[] {
  const all = packages(graph);
  const names = new Set(all.flatMap((p) => (p.colormaps ?? []).map((m) => m.name)));
  return all.flatMap((p) => [
    ...(p.colormaps ?? []).flatMap((m) => problems(m).map((n) => `${p.id}: colormap ${n}`)),
    ...(p.colormap && !is_built_in_colormap(p.colormap) && !names.has(p.colormap)
      ? [`${p.id}: no colormap named ${p.colormap}; cards keep their kind's colour`] : []),
  ]);
}
