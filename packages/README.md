# Packages

What MndFlow shares with the other mnd projects. Neither package touches a page or a browser, and neither is published to npm:
the projects that use them carry a copy.

| Package | Holds | Uses | Copied into |
|---|---|---|---|
| [`cards`](cards/src) | Reads system cards, joins them into one system, checks them, and works out flows, relations and slides | `glyphs`, `yaml` | MndMap, MndSite, MndFeed |
| [`glyphs`](glyphs) | Icons, line heads, colormaps and statuses, as data | nothing | MndMap |

What the card reader does, rule by rule, is in [`docs/system-cards.md`](../docs/system-cards.md).

## Rules

`test/law.test.ts` checks these:

- `cards` may import `glyphs`. No other import between packages is allowed.
- A package is imported by its name, never by a path inside it.
- A package never uses browser storage or starts a download. That is for the app.

## Change one

Change it here, never in a copy. Then, from the root of the repository:

```sh
npm test
npm run release:cards                # copy the card reader into the projects beside this one
npm run release:cards -- --check     # say whether each copy is current
```

`glyphs` is packed instead: `npm run pack -w @mnd/glyphs` writes a `.tgz` in `packages/glyphs`. It goes in MndMap's `vendor`
folder, where MndMap's `package.json` names it by its version.
