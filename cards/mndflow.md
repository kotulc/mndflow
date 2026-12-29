# MndFlow

icon: graph
color: red
description: The interactive graph explorer and component visualization utility.
purpose: Support visual user inspection of related systems.
inputs: docs (system cards and models), config (colors and icons)
outputs: diagrams
maintains: glyphs, icons, accent color maps and system visual design language (communicated via inspection and legend)

## Card reader

type: library
status: active
description: Reads system cards, joins them into one system, and says what is missing.
inputs: docs (system cards), config (colors and icons)
outputs: system
depends on: Glyphs
repo: https://github.com/kotulc/mndflow

## Diagram reader

type: app
status: active
description: Draws a system to move around in, with all a card says beside it.
inputs: system
outputs: diagrams
depends on: Card reader, Glyphs

## Model editor

type: app
status: active
description: Edits a model as blocks and lines, and keeps every change so it can be undone.
inputs: models
outputs: models
depends on: Glyphs

## Glyphs

type: library
status: done
description: The icons and colors every mnd tool draws with.
maintains: icons, colors
