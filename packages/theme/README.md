# @mnd/theme

**The ramp, as CSS custom properties, and the icons and chrome that read it.** No build step.

| | |
|---|---|
| **Entry** | `ramp.css` and `base.css`; `shell.css` on its own for a host that wants the chrome; `src/index.ts` for the icons, the names and the chrome components |
| **Depends on** | the suite's sheet, `mndmap/theme.css` (`--mnd-*` tokens, the app bar, the card), loaded by the host first; without it the ramp falls back to neo |
| **Proven by** | nothing to prove — it declares values. What reads them is proven in `stage` |

## Where it sits

```
web · kit
└─ explorer · stage · options · tray
   └─ theme   ◀ stylesheets, and nothing below
```

## Running it

```sh
npm run dev -w @mnd/explorer         # any harness shows the ramp; there is nothing else to run
```

```ts
import "mndmap/theme.css";
import "@mnd/theme/ramp.css";
import "@mnd/theme/base.css";
```

**Nothing to build and nothing to test** — it declares values, and what reads them is proven in `stage`.

## What is in here

| | Is |
|---|---|
| `ramp.css` | the slots and their steps, per theme, mixed from the suite's ground and ink |
| `shell.css` | the chrome — the reset, the app bar's place (the suite's `.mnd-appbar`, run compact at 40px), the `.app` grid, the one bar height, the crumbs, the strip and the tray's frame. What `@mnd/kit/shell.css` is |
| `base.css` | the page ground: `shell.css` first, then what the app alone reads |
| `src/shell.tsx` | `WorkspaceHeader` (the suite's app bar: `.mnd-identity`, `.mnd-where`, `.mnd-tools` of `.mnd-tool`) and `TrayFrame` — the chrome as components, naming no graph; **a panel folds to the edge it is docked to** (`dock`: a bar at the foot, a `Rail` at a side), its chevron pointing the way it will go — and `useZone`, which region has the keys, outlined by `shell.css` |
| `src/markdown.tsx` | `Markdown` and `Inline` — **the one renderer**: `react-markdown` with GitHub's tables and task lists, never an HTML string. A link answers ctrl+click |
| `src/face.tsx` · `face.css` | `CardFace` — **the one drawing of a card**, wherever one is drawn: the suite's card (`.mnd-card`: an identity edge on the left in the family's colour, the head row of icon, name and kind word, then a facts line); small, the head and the marks; large, the name and its markdown. It names no graph: what it says and how it is painted are handed to it |
| `src/icons.tsx` | `Icon`, one icon drawn from `@mnd/glyphs`; `src/heads.tsx` its line heads as markers. The set itself (glyphs): roles (the root among them), the explorer's section words, and the system marks — **a stand-in's written as a word** (`Ref`, `Pkg`), **what describes a card drawn** (`data`, a database) |

## How the ramp works

**Slots × steps.** A **step** is a job — fill, line, edge, ink, dim, stroke — and means the same job in every slot. A **slot** is a family: some a definition may pick from, and four reserved to the app.

**The four reserved slots keep their hue across every theme**, because what they mean does not change with the palette:

| | Means |
|---|---|
| `away` | elsewhere — a reference, another tree |
| `note` | description rather than structure |
| `error` | something is wrong |
| `warn` | something needs attention |

- **A definition picks a slot and an emphasis, or a hue the theme takes at its own chroma — never a hex.** Two things looking alike is two things being alike.
- **Steps are computed from a few numbers rather than written out**, so a new theme is about twenty values and not a table of hexes.
- **The shell's tokens are the suite's** (`--mnd-*`, 2026-12-12) and the ramp is mixed from them, so the header cannot drift from the drawing, nor mndflow from mndmap and mndsite.
- **Three themes, the suite's**: `neo` (the greens, set in mono), `modern` (the cyanotype), `light`.
- **Selection is the app speaking about your model**, so it takes the accent and no definition may claim it.
