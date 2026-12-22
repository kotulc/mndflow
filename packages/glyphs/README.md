# glyphs

**The icon set, line heads and colormaps as data**: SVG paths on one 24-unit grid at one stroke weight, which icon each role and system mark wears, the heads a line may draw, and the colormap rules (docs/colormaps.md). No React, no DOM, no dependencies, so the drawing (theme, views) and other apps (mndmap, mndsite, through `@mnd/kit`) draw from one set.

| Export | Holds |
|---|---|
| `PATHS`, `paths`, `known`, `names`, `GRID`, `WEIGHT` | every icon by name |
| `ROLE_ICON`, `role_icon` | the icon each role wears |
| `MARK_ICON`, `mark_icon` | the icon each system mark stamps |
| `HEAD_SHAPES` | the heads a line may draw: arrows, diamonds, crow's feet, the anchor bar, a message's dot |
| `Colormap`, `resolve`, `legend`, `problems` | a colormap's rules: the first a card's paths match, the legend rows used, what is wrong |
| `tag`, `under`, `ID_HUES`, `hue_of` | a path normalised, whole-segment prefix, the suite's eight identity hues |
