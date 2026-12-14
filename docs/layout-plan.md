# Layout plan

**Make flow-type diagrams as consistent as mermaid's while keeping interactive nodes.** Drafted 2026-12-14 at the user's request; nothing is built yet. Deleted once built, its rules moved into design.md and code-homes.md.

## Why ours are inconsistent

Mermaid lays out flowcharts with dagre (optionally ELK). We already depend on both (`@dagrejs/dagre`, `elkjs`). Mermaid has no better engine. It uses the engine more simply.

| Mermaid | mndflow today | Where |
|---|---|---|
| direction set by the author (`TD`, `LR`), never changed | direction follows the canvas's shape, and both are tried with the nearer kept, so a resize or opening the tray can flip a layout | views `flow.ts` (`SHAPE.aspect`), `layered.ts` |
| one layout run over the whole diagram, subgraphs included | each container laid out separately, inside out; regions forced into bands, so crossings are only minimised within each piece | views `flow.ts`, `bands.ts` |
| lines routed by the same run that placed the nodes | nodes placed by ELK, lines routed afterwards by libavoid or our own router, so lines ignore the ranks | views `avoid.ts`, `route.ts` |
| no adjustments after layout | asides floated beside their tie outside the engine; snapping to a grid | views `float.ts`, `size.ts` |

Mermaid's renderer draws a static SVG, so taking it would lose React Flow's nodes. Taking only its layout gives us nothing we don't already have. **What we borrow is its approach.**

## Decisions needed (the user)

| Question | Recommendation | Conflicts with |
|---|---|---|
| **Fixed direction** for flow-type diagrams (flow, state and dataflow at least; each kind in docs/diagrams says): set by the diagram, top-to-bottom by default, never from the canvas | yes. A direction that never changes is where the consistency comes from | design.md *every card is placed automatically*: "whichever fits the canvas's shape"; the user, 2026-11-21: "inputs to outputs along the canvas"; *Fewer choices* (orientation from canvas shape) |
| **Name of the setting** | `direction: down \| across` on the diagram. Not `dir`, which already means a line's arrow direction | none |
| **Scope** | flow-type diagrams only. Treemaps, maps and packed views keep fitting the canvas | none |
| **Mermaid text as an import format** | defer. Agents write mermaid well, but its flowchart parser isn't published separately | none |

## Steps

| # | Work | Done when |
|---|---|---|
| 1 | **Benchmark:** the example's flow-type diagrams written once as mermaid; renders saved beside ours | the user has a side-by-side to judge each later step against |
| 2 | **Fixed direction:** read the diagram's `direction`; drop the both-ways trial and `SHAPE.aspect` for flow-type diagrams | a resize or the tray opening never changes a flow's layout |
| 3 | **One run:** one ELK layered run over the whole diagram (`elk.hierarchyHandling: INCLUDE_CHILDREN`), regions as ELK subgraphs instead of forced bands, asides inside the run | containers no longer laid out piece by piece; fewer crossings on the shop's diagrams |
| 4 | **ELK's own routes:** take ELK's orthogonal edge sections and ports as the drawn lines; libavoid and `route.ts` only for views ELK doesn't lay out | lines follow the ranks; no line crosses a card |
| 5 | **Same input, same picture:** no heuristic depends on canvas size; nothing is snapped after layout | the same file always draws the same layout |
| 6 | **Clean up:** delete what steps 2–5 make dead (banding for flows, float placement for flows, routing paths); record the homes | code-homes.md updated; design.md rule rewritten |

Each step is checked visually against step 1's renders and the samples (model first, then elements), in neo and light, at two zooms and two canvas shapes.

## mndmap

| Item | Detail |
|---|---|
| **No API change for decks** | layout stays in views; decks already carry `at`/`w`/`h`/`points`/`label_at`, so new layouts reach mndmap's Player through `deck_of` |
| **Decks will look different** | mndmap is told before step 2 lands, with before/after renders |
| **A layout entry point** (if mndmap wants it) | mndmap will illustrate its own content with mndflow's glyphs and diagrams; one exported function (a diagram's blocks and lines in, placed boxes and routed lines out) shipped in the kit beside the glyphs, agreed in suite.md first |
| **One version** | layout changes ship with a kit release, and mndmap vendors it as it vendors glyphs |
