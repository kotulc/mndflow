# mndflow

**MndFlow draws a system from its cards, and lets you walk through it.** You describe each part in a few lines of Markdown,
a [system card](https://mndspace.io/configure/system-cards/). MndFlow works out the diagrams: how work flows through the parts,
how they relate, what each one connects to, and what there is to read about it.

[Open the app](https://kotulc.github.io/mndflow/) · [Read the docs](https://kotulc.github.io/mndflow/get-started/introduction/)

- **Nobody draws the diagrams.** They follow from what the cards say, so they change when the cards do.
- **It only shows.** Cards are edited where they are written, by a person or an agent, and never in the app.
- **It shows all content.** Every page, post and medium of a network, and what links to, shows or holds it.
- **It shows any system.** A folder of cards, a site, a network of sites, or any graph as JSON.

## Run it

You need Node 18 or later.

```sh
npm install
npm run dev        # http://localhost:5173
```

To write and check cards, or to draw them without the app, use the `mnd` command from
[mndhub](https://github.com/kotulc/mndhub): `mnd card`, `mnd check`, `mnd read`, `mnd draw`.

## What is here

| Folder | Holds |
|---|---|
| `apps/web` | The app: its library, the diagrams and the details beside them |
| `packages/cards` | Reads cards, joins them into a system and checks them. MndMap, MndSite and MndHub each carry a copy |
| `packages/glyphs` | The icons, line heads, colors and statuses, as data |
| `site/docs` | The pages of the site. Its settings are in `mndsite.yaml` |
| `cards` | MndFlow's own system cards |
| `docs` | How the shared parts work: system cards and colormaps |

## Work on it

```sh
npm test                    # every test
npm run typecheck
npm run lint:css
npm run release:cards       # copy the card reader into the projects beside this one
npm run release:reader      # copy the diagram explorer into mndsite
npm run example:space       # refresh the example system the app holds
```

`packages/cards` and the explorer are copied, not published. Change them here, then run the release script.

## The site

The docs and the app are one site, built with [mndsite](https://github.com/kotulc/mndsite) and published on every push to `main`.

```sh
npm run build:site                    # the app, into the site
npx github:kotulc/mndsite dev         # the site, at http://localhost:3000
```

## License

MIT
