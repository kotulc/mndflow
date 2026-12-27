# Colormaps

A colormap colours cards by what they are about, and marks where they stand, by their tags, kind or folder. One rule set colours every card of a diagram, its legend and the deck written from it. The rules are shared with mndmap and mndsite through `@mnd/glyphs` (`resolve`, `legend`, `tag`).

## One channel per question

| Question | Channel |
|---|---|
| what is it? (kind) | the head icon |
| what is it about? (category) | the identity edge and tint, from the active colormap |
| where does it stand? (status) | a status icon in ink in the head row, left of the kind, from the active colormap |
| what family? | border style and weight |
| what is it labelled? | outlined chips |

Neither colour nor status stands alone: every rule has a name, and the legend lists the rows a view uses.

## A colormap

Kept on the package's root block in `package.json`, beside the library:

```json
"colormap": "shop-domains",
"colormaps": [
  { "name": "shop-domains", "by": "tag", "fallback": "kind", "rules": [
    { "match": "domain/payments", "colour": 6, "name": "Payments" },
    { "match": "external api", "colour": 8, "name": "Outside" }
  ] }
]
```

| Key | Meaning |
|---|---|
| `name` | what a package or diagram names it by |
| `by` | `tag`, `kind` or `folder`: the paths a rule matches |
| `rules` | in order; per channel, the first rule giving a colour, and the first giving a status, that any of a card's paths matches wins, never the order of its tags; so a card's colour and status never cost each other |
| `match` | a path; matches itself and everything below it, by whole segments (`risk` matches `risk/critical`) |
| `colour` | `1..8`, the suite's identity colours (`--mnd-id-N`), following the theme |
| `hue` | `0..360`, an exact hue; exactly one of `colour` and `hue` |
| `status` | a status (below); a rule gives a colour, a status or both |
| `name` (rule) | the legend row; defaults to `match` |
| `fallback` | `kind` (the card keeps its kind's colour, keyed by its kind's word after the rules) or `none` (neutral) |

## Status

| Status | Icon | Means |
|---|---|---|
| `done` | a circle with a check | built and running |
| `active` | a circle with a quarter filled | being built now |
| `blocked` | a circle crossed | waiting on something |
| `planned` | a dashed circle | agreed, not started |

`@mnd/glyphs` `STATUS_ICON` holds the set. A status is drawn in ink, never in colour: colour says what a card is about. The example tags its lifecycle (`lifecycle/active`) and maps each tag to a status.

## Paths

| Subject | Path |
|---|---|
| tag | its name under the tags it extends, outermost first: `risk/critical` |
| kind | the definitions it extends, past `base`'s: `service/api gateway` |
| folder | the names of what holds it, outermost first: `shop/payments` |

Paths are normalised alike everywhere (`tag`): NFKC, lower case, each segment's runs of other than letters and digits one space, empty segments dropped.

## Which applies

| Rule | Detail |
|---|---|
| order | a diagram's `colormap`, else its package root's, else `kind` |
| built in | `kind` (today's look), `tag` (top-level tags in list order, each its own hue, else the next identity colour), `none` |
| lookup | a name is a built-in first, then the layer's own package's colormaps, then any other package's; a name naming none is `kind` |
| problems | collect notes a rule matching nothing, giving both `colour` and `hue`, an unknown status, or neither a colour nor a status, and a package naming no colormap |

## Where it shows

| Surface | Shows |
|---|---|
| card | its edge and tint in the rule's colour; a block holding a diagram too, over its diagram kind's |
| tag pill | tinted by the rule its tag matches, when the layer colours by tag |
| legend | a row per colour rule the view uses, in rule order, then a row per kind colour a fallback shows, then a row per status: everything shown is named; always shown on the stage, in the canvas's foot band |
| head row | the status icon, in ink, left of the kind word; as the row narrows, the kind word drops whole first, then the status, and only then is the name cut (with mndmap) |
| deck | node and box `colour: 1..8` (or `hue`, never both) and `status`; and the deck's `legend: [{ name, colour \| hue \| status }]`, only rows used, status rows after the colours; a family colour (the theme's) is not carried, so drawn plain and not keyed |
