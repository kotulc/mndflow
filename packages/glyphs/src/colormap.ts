/** **Colormaps** (docs/colormaps.md): a named, ordered set of rules giving a card its identity
 *  colour, its status or both, by its tags, kind or folder. Plain data and pure functions, so
 *  mndflow, mndmap and mndsite resolve a card the same way. */

import { is_status, type Status } from "./status.ts";

/** The identity hues, `--mnd-id-1..8` in mndmap's theme, in order: a colour `N` is the hue at
 *  `N - 1`. Kept in step with `mndmap/theme.css`. */
export const ID_HUES: readonly number[] = [210, 25, 290, 100, 165, 340, 250, 60];

/** One rule: what it matches, the colour it gives (`colour`, an identity 1..8, or an exact
 *  `hue`), the status it gives, and the name its legend row reads. */
export type ColormapRule = { match: string; colour?: number; hue?: number; status?: string;
                             name?: string };

/** What a colormap reads first, and what an unmatched card wears. */
export type ColormapBy = "tag" | "kind" | "folder";
export type ColormapFallback = "kind" | "none";

export type Colormap = { name: string; by: ColormapBy; rules: readonly ColormapRule[];
                         fallback?: ColormapFallback; description?: string };

/** What a card offers a colormap: its tags and its kind as paths (`risk/critical`), its folder. */
export type Subject = { tags?: readonly string[]; kind?: string; folder?: string };

/** A colour: an identity, which follows the theme, or an exact hue. */
export type Paint = { colour: number } | { hue: number };

/** A legend row: its name, and its colour or its status. */
export type LegendRow = { name: string } & (Paint | { status: Status });

/** A path cut into its segments, each cleaned: NFKC, lower case, every run of anything but
 *  letters and digits one space, trimmed; empty segments dropped. */
function segments(path: string): string[] {
  return path.normalize("NFKC").toLowerCase().split("/")
    .map((s) => s.replace(/[^\p{L}\p{M}\p{N}]+/gu, " ").trim()).filter(Boolean);
}

/** **A tag as all three tools write it** (`Risk / Critical` → `risk/critical`, `a//b/` → `a/b`):
 *  mndsite's `normalize_tags` and every match go through it. */
export function tag(value: string): string {
  return segments(value).join("/");
}

/** Whether `path` is `match` or lies under it, whole segment by segment. */
export function under(path: string, match: string): boolean {
  const [p, m] = [segments(path), segments(match)];
  return m.length > 0 && m.length <= p.length && m.every((s, i) => s === p[i]);
}

/** A rule's colour, where it gives exactly one valid colour. */
export function paint_of(rule: ColormapRule): Paint | null {
  const colour = Number.isInteger(rule.colour) && rule.colour! >= 1 && rule.colour! <= ID_HUES.length;
  const hue = typeof rule.hue === "number" && rule.hue >= 0 && rule.hue <= 360;
  if (colour === hue) return null;
  return colour ? { colour: rule.colour! } : { hue: rule.hue! };
}

/** The hue a colour paints with: an identity's, or its own. */
export function hue_of(paint: Paint): number {
  return "hue" in paint ? paint.hue : ID_HUES[paint.colour - 1]!;
}

/** The paths a colormap reads off a card, by its `by`. */
function paths_of(map: Colormap, card: Subject): readonly string[] {
  return map.by === "tag" ? card.tags ?? [] : map.by === "kind" ? [card.kind ?? ""]
    : [card.folder ?? ""];
}

/** The first rule, in the colormap's order — never the order of the card's tags — that gives
 *  what `gives` finds and one of the card's paths matches. */
function first<T>(map: Colormap, card: Subject, gives: (r: ColormapRule) => T | null)
    : { rule: ColormapRule; got: T } | null {
  const paths = paths_of(map, card);
  for (const rule of map.rules) {
    const got = gives(rule);
    if (got && paths.some((p) => under(p, rule.match))) return { rule, got };
  }
  return null;
}

/** **The colour a card takes**: the first rule giving a colour that the card matches; none where
 *  no rule does, and the caller falls back. Each channel is its own first rule, so a card's
 *  colour and its status never cost each other. */
export function resolve(map: Colormap, card: Subject): { rule: ColormapRule; paint: Paint } | null {
  const hit = first(map, card, paint_of);
  return hit ? { rule: hit.rule, paint: hit.got } : null;
}

/** **The status a card takes**: the first rule giving a status that the card matches. */
export function status_of(map: Colormap, card: Subject)
    : { rule: ColormapRule; status: Status } | null {
  const hit = first(map, card, (r) => (is_status(r.status) ? r.status : null));
  return hit ? { rule: hit.rule, status: hit.got } : null;
}

/** **The legend**: a row for each rule in `used` (rules as `resolve` and `status_of` returned
 *  them), its colour rows in the colormap's order, then its status rows, each named — its `name`,
 *  else what it matches. A rule giving both is a row of each. */
export function legend(map: Colormap, used: Iterable<ColormapRule>): LegendRow[] {
  const seen = new Set(used);
  const rules = map.rules.filter((r) => seen.has(r));
  const name = (r: ColormapRule) => r.name ?? r.match;
  return [...rules.flatMap((r) => {
    const paint = paint_of(r);
    return paint ? [{ name: name(r), ...paint }] : [];
  }), ...rules.flatMap((r) => (is_status(r.status) ? [{ name: name(r), status: r.status }] : []))];
}

/** What is wrong with a colormap, as sentences: a rule matching nothing, giving both colours, a
 *  colour out of range, an unknown status, or neither a colour nor a status. Empty where it is
 *  sound. */
export function problems(map: Colormap): string[] {
  return map.rules.flatMap((r, i) => {
    const at = `${map.name} rule ${i + 1} (${r.match || "?"})`;
    if (!segments(r.match ?? "").length) return [`${at} matches nothing`];
    if (r.colour !== undefined && r.hue !== undefined) return [`${at} gives both colour and hue`];
    if (r.status !== undefined && !is_status(r.status)) return [`${at} gives no status called ${r.status}`];
    const coloured = r.colour !== undefined || r.hue !== undefined;
    if (coloured && !paint_of(r)) return [`${at} needs colour 1..${ID_HUES.length} or hue 0..360`];
    return coloured || r.status !== undefined ? [] : [`${at} gives no colour, hue or status`];
  });
}
