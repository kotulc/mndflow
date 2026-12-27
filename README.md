# mndflow

**Rapid visual modeling for understanding complex systems.** Documents, code, hardware — any existing system, translated into blocks and explored from several perspectives: the block diagram of each layer, and the section slices the explorer cuts through the same tree. mndflow is the editor and the kit; **mndmap**, a separate repo, is the viewer built on it.

**Agent and data first.** Every element, package and workspace is JSON, and the CLI does headless what the app does. No server and no language model: one log lives in the browser, the graph is folded from it, and agents work through files and the CLI.

**Everything is a block.** What a block *is* comes from a **definition** in a package rather than a form the engine hardcodes, so the same graph reads as plain blocks to one person and as SysML to another. Nobody has to learn a notation to use it.

```
┌──────────────────────────────────────────────────────────────┐
│ mndflow  12 blocks · 34 steps      undo redo  ex im  ▤  ◐    │  header: identity, and
├──────────────┬───────────────────────────┬───────────────────┤  controls that reach a port
│ library      │   ┌╌╌╌╌╌╌╌╌┐              │ overview  card …  │
│ models       │   ┆ Edge   ┆ ─▶ ( Billing )│ why it matters   │  stage: one layer, and a
│ ▾ example    │   ┆ ▪ ▪    ┆              │ walk  ‹ next ›    │  grid is a block on it
│   ▾ Checkout │   └╌╌╌╌╌╌╌╌┘              │  1 Gateway        │
│    ├─ Auth   │                           │  2 Storefront     │  tray: beside a landscape
│    └─ Rate…  │                           │                   │  canvas, below a portrait
│  explorer    │                           │                   │  one; a model's walk in
└──────────────┴───────────────────────────┴───────────────────┘  its overview
```

---

## Getting started

**Prerequisites:** Node 18+.

```sh
npm install
npm run dev        # http://localhost:5173
```

A fresh browser opens the model (the example shop), as `mndflow.yaml` says; an existing workspace in the browser always wins.

### Using it

| Where | What you can do |
|---|---|
| **Header** | undo, redo, import, export, a new workspace, the theme — each reaches a **port**, never the graph |
| **Explorer** | a section chain — **library** (every package, its definitions in their folders, each with its parts, and where each is used) and **models** (every loaded package's models, the one place things are drawn) — and the menu that hangs off the tree. **The explorer browses; the canvas is the target**: choosing a row selects it, opening one (Enter, double-click, →) moves the canvas. The canvas shows each section as a **map** of chips; in the models, entering a model or a diagram draws it; in the library, entering a used definition draws its **registry**: where it is used, grouped by model |

| **Stage** | **the left button works what is there; the right button makes something new.** Within the right button a click makes what sits at a point and a drag makes what has extent. A click here selects and never navigates |
| **Options** | the palette the focus's family draws with, the quick editor (the workspace, the open package, something new in the focus) and what a right drag draws. No layout to choose: every card is placed automatically |
| **Tray** | open from the start, on whatever is picked — and on the root, with its `workspace` tab, when nothing is: where the workspace is exported, whole or as a package. What the open layer holds, as rows; a block's element, fields and contents; the card size, key and lattice. A block with a schema offers its fields as a diagram |

Work is kept in IndexedDB as you go; **export** writes the whole graph to a file that **import** reads back.

---

## The repo

**One repo, npm workspaces, one version, never published.** The package map and what each package may depend on live in the monorepo README under `packages/`; every package carries its own README and `docs/`. **The one law** — dependencies run one way, and only `core` names a closed set — is a test, `test/law.test.ts`. The loop and the seams are in `docs/spec.md`.

---

## Development

```sh
npm run dev                          # the web app
npm test                             # every suite in the workspace
npm run typecheck                    # the whole tree, one pass
npm run build -w @mnd/web            # a production bundle
npm run release:kit                  # build, pack and stamp @mnd/kit
npm run dev -w @mnd/stage            # one surface alone — also explorer, tray
npm run start -w @mnd/cli -- fold related
npm run samples                      # collect the packages, then the model and elements
npm run example                      # collect samples/example, one diagram file per block, into samples/example.json and its package
npm run elements                     # collect samples/elements, the enumerations, into samples/elements.json
npm run packages                     # re-collect catalogue packages from packages/defs/src/packages/
npm run base                         # re-collect base from packages/defs/src/base/
```

**`@mnd/kit` is the one thing that ships.** The headless stack as a single built package, plus `kit/react` and `kit/react.css` — the viewer, the explorer and a read-only tray, with the tray and display state the app itself runs on — packed, never published. `release/` carries the tarball and a manifest naming its version, commit and integrity, so a consumer can check what it is holding.

### Releasing the kit

**The manifest stamps `HEAD`, so commit before packing** — a dirty tree packs something the recorded commit does not describe.

**Re-pinning mndmap** to a tarball of the same version: `npm install ./vendor/mnd-kit-<version>.tgz` there, not a plain `npm install` — npm otherwise keeps its cached copy of that version.

1. `npm version minor -w @mnd/kit --no-git-tag-version` — or `patch` / `major`
2. Commit the bump, `package-lock.json` included
3. `npm run release:kit` — writes the tarball and `release/kit.json`
4. Commit `release/`
5. `npm run release:kit -- --check` — optional, confirms the tarball matches its manifest

---

## The site

**The project's pages and the app itself, published with [mndsite](https://github.com/kotulc/mndsite)** on every push to `main` (`.github/workflows/pages.yml`). The pages are `site/docs/`, the settings `mndsite.yaml`. The app is built into `site/assets/app/`, which Git ignores, and `site/docs/app.md` shows it.

```sh
npm run build:site                    # the app, into the site
npx github:kotulc/mndsite dev         # the site, http://localhost:3000
```

---

## The documents

Under `docs/`, and they describe the **goal state** rather than what is built. They span both mndflow and mndmap:

| | |
|---|---|
| `design.md` | the vision, the driving concepts, and the model's rules. **Authoritative** |
| `definitions.md` | the vocabulary the others are written in |
| `spec.md` | what crosses packages: the seams, ports, kit, apps and tests |
| `stories.md` | what somebody is trying to do |
| `code-homes.md` | one rule, one home: where each rule's code lives |
| `backlog.md` | deferred and future work, and known edges |

**What one package alone decides lives in that package's `docs/`**, never here.
