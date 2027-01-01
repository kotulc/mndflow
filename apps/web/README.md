# The app

MndFlow in the browser: a library of diagrams, and the reader that opens them. It only shows. Nothing is edited here, and no
file opened from your computer is sent anywhere.

```sh
npm run dev            # from the root: http://localhost:5173
npm run build:site     # build it into the docs site, at site/assets/app
```

## Two builds

| Page | Starts at | Is |
|---|---|---|
| `index.html` | `src/main.tsx` | The app: the library, and the reader |
| `reader.html` | `src/reader/main.tsx` | The reader alone. `npm run release:reader` puts it in MndSite, which copies it into each site that has cards |

## What it opens

With `?system=<address>`, the system at that address. Otherwise the first of these there is:

1. The network's index, where the page holding the app names a hub that answers.
2. The site holding the app, where it has cards and is not in the example.
3. The example, `public/mndspace.json`. `npm run example:space` refreshes it.

| After the app's address | Opens |
|---|---|
| nothing more | The library |
| `?at=mndmap` | The library, at another site |
| `#mndmap/` | Inside a card |
| `#mndmap` | The drawing a card is in, with that card picked |
| `?view=connections` | One of the ways to draw it |
| `?content=` | All the network's content, from its hub's `api/content`. `&at=mndmap` keeps to a site, `&kind=image` to a kind |
| `?content=<address>` | The same, with one page or medium picked |

## Where things are

| File in `src` | Does |
|---|---|
| `App.tsx` | Chooses between the library and the reader, and keeps the address in step |
| `host.ts` | Talks to the page that holds the app: its theme and its search box |
| `reader/Reader.tsx` | One place at a time: contents at the left, the drawing, details at the right |
| `reader/places.ts` | The ways each card can be drawn, and what the library lists |
| `reader/place.ts`, `reader/elk.ts` | Lay a drawing out, with ELK in a worker |
| `reader/Drawn.tsx`, `reader/marks.tsx` | Draw cards, frames and lines, on React Flow |
| `reader/MapView.tsx`, `reader/tiles.ts` | The pages of a card, as a treemap |
| `reader/Content.tsx`, `reader/contents.ts` | All the content, as a map or a list |
| `reader/Outline.tsx`, `reader/Panel.tsx` | The two sidebars |
| `reader/things.ts` | What passes between cards, as something to open |
| `reader/Present.tsx`, `reader/deck.ts` | Play a presentation, with MndMap |
| `reader/systems.ts`, `reader/Open.tsx` | Read a system from an address or from your own files |

The library, the theme and the player come from [MndMap](https://github.com/kotulc/mndmap). Reading cards is
[`packages/cards`](../../packages).
