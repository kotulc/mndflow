/** **Colormaps** (docs/colormaps.md): a named, ordered set of rules giving a card its identity
 *  colour by its tags, kind or folder. Plain data and pure functions, so mndflow, mndmap and
 *  mndsite resolve a card the same way. */


/** The identity hues, `--mnd-id-1..8` in mndmap's theme, in order: a colour `N` is the hue at
 *  `N - 1`. Kept in step with `mndmap/theme.css`. */
export const ID_HUES: readonly number[] = [210, 25, 290, 100, 165, 340, 250, 60];

/** One rule: what it matches, the colour it gives (`colour`, an identity 1..8, or an exact
 *  `hue`), and the name its legend row reads. */
export type ColormapRule = { match: string; colour?: number; hue?: number; name?: string };

/** What a colormap reads first, and what an unmatched card wears. */
export type ColormapBy = "tag" | "kind" | "folder";
export type ColormapFallback = "kind" | "none";

export type Colormap = { name: string; by: ColormapBy; rules: readonly ColormapRule[];
                         fallback?: ColormapFallback; description?: string };

/** What a card offers a colormap: its tags and its kind as paths (`risk/critical`), its folder. */
export type Subject = { tags?: readonly string[]; kind?: string; folder?: string };

/** A colour: an identity, which follows the theme, or an exact hue. */
export type Paint = { colour: number } | { hue: number };

/** A legend row: its name and its colour. */
export type LegendRow = { name: string } & Paint;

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

/** **The rule a card takes**: the first, in the colormap's order — never the order of the card's
 *  tags — that one of the card's paths (by the colormap's `by`) matches; none where no rule does,
 *  and the caller falls back. */
export function resolve(map: Colormap, card: Subject): { rule: ColormapRule; paint: Paint } | null {
  const paths = map.by === "tag" ? card.tags ?? [] : map.by === "kind" ? [card.kind ?? ""]
    : [card.folder ?? ""];
  for (const rule of map.rules) {
    const paint = paint_of(rule);
    if (paint && paths.some((p) => under(p, rule.match))) return { rule, paint };
  }
  return null;
}

/** **The legend**: a row for each rule in `used` (rules as `resolve` returned them), in the
 *  colormap's order, each named — its `name`, else what it matches. */
export function legend(map: Colormap, used: Iterable<ColormapRule>): LegendRow[] {
  const seen = new Set(used);
  return map.rules.filter((r) => seen.has(r)).flatMap((r) => {
    const paint = paint_of(r);
    return paint ? [{ name: r.name ?? r.match, ...paint }] : [];
  });
}

/** What is wrong with a colormap, as sentences: a rule with both colours, neither, or one out of
 *  range, or one matching nothing. Empty where it is sound. */
export function problems(map: Colormap): string[] {
  return map.rules.flatMap((r, i) => {
    const at = `${map.name} rule ${i + 1} (${r.match || "?"})`;
    if (!segments(r.match ?? "").length) return [`${at} matches nothing`];
    if (r.colour !== undefined && r.hue !== undefined) return [`${at} gives both colour and hue`];
    return paint_of(r) ? [] : [`${at} needs colour 1..${ID_HUES.length} or hue 0..360`];
  });
}
