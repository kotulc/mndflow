# Colormaps

A colormap colors things by what they are about, and marks where they stand, from their tags, kind or folder. The rules are in
`packages/glyphs` (`colormap.ts`, `status.ts`). MndMap exports them, and MndSite reads the same file for its pages
(`theme.colormap`). System cards are colored by `look.yaml` instead ([System cards](system-cards.md#look)); they share the
statuses below.

## A colormap

```yaml
name: Risk
by: tag
rules:
  - match: risk/critical
    colour: 6
    name: Critical risk
  - match: lifecycle/active
    status: active
```

| Key | Means |
|---|---|
| `name` | What it is called |
| `by` | `tag`, `kind` or `folder`: what a rule matches |
| `rules` | In order. The first rule that matches and gives a color sets the color. The first that gives a status sets the status |
| `match` | A path. It matches itself and all below it, by whole segments: `risk` matches `risk/critical` |
| `colour` | `1` to `8`, one of the shared hues (`--mnd-id-N`), which follow the theme |
| `hue` | `0` to `360`, an exact hue. A rule has `colour` or `hue`, never both |
| `status` | One of the statuses below. A rule gives a color, a status or both |
| `name`, in a rule | Its row in the legend. Left out, it is `match` |
| `fallback` | `kind` or `none`: what the tool drawing it should do where no rule matches |

- The order of the rules decides, never the order of a thing's tags.
- `problems` lists what is wrong with a colormap, and `legend` gives the rows for the rules used: colors first, then statuses.

## Status

| Status | Icon | Means |
|---|---|---|
| `done` | a circle with a check | built and running |
| `active` | a circle with a quarter filled | being built now |
| `blocked` | a circle crossed | waiting on something |
| `planned` | a dashed circle | agreed, not started |

A status is drawn in ink, never in color: color says what a thing is about.

## Paths

`tag` writes every path the same way: NFKC, lower case, with each run of anything but letters and digits as one space, and
empty segments dropped. `Risk / Critical` is `risk/critical`.
