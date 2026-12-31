# glyphs

The icons, line heads, colormaps and statuses of the mnd projects, as data. There is no React, no page and no dependency, so
every project draws from one set. Icons are SVG paths on a grid of 24 units, in one stroke weight.

| Export | Holds |
|---|---|
| `PATHS`, `paths`, `known`, `names`, `GRID`, `WEIGHT` | Every icon by name |
| `drawn`, `SOLID` | An icon as markup to draw, and the few that are filled |
| `ROLE_ICON`, `role_icon`, `MARK_ICON`, `mark_icon` | The icon a role or a mark has |
| `HEAD_SHAPES` | The heads a line can have |
| `resolve`, `status_of`, `legend`, `problems`, `paint_of` | What a [colormap](../../docs/colormaps.md) gives a card, the legend it needs, and what is wrong with it |
| `STATUS_ICON`, `is_status` | The statuses, and the icon of each |
| `tag`, `under` | A tag written the usual way, and whether one is under another |
| `ID_HUES`, `hue_of` | The eight shared hues |

How a change here reaches MndMap is in [Packages](../README.md#change-one).
