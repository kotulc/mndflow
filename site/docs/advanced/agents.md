---
title: Work with agents
moved_from: /agents/
description: Let an agent describe a system, answer questions about it and draw it
---

# Work with agents

An agent describes a system by writing [cards](https://mndspace.io/configure/system-cards/): one short Markdown file for each
part. MndFlow draws what the cards say, so there is no diagram to write or keep up to date.

## Set it up

The `mnd` command makes and checks the cards. Start a folder with it:

```bash
npx github:kotulc/mndhub init my-system
cd my-system
npm install
```

The folder holds `AGENTS.md`, which tells an agent how to write cards. Then ask for what you want:

> Read this repository and describe it as system cards. Check your work, and fix what it reports.

## What an agent can run

| Command | Does |
|---|---|
| `npm run -s mnd guide` | Prints how to write cards |
| `npm run -s mnd check -- --json` | Lists what is wrong and what could say more. It fails while there are errors |
| `npm run -s mnd read` | Prints every card, how they relate and what passes between them, as JSON |
| `npm run -s mnd read "Checkout"` | Prints one card and the cards next to it |
| `npm run -s mnd draw` | Saves the main diagram as an SVG picture |
| `npm run -s mnd draw "Checkout" -- --view connections` | Draws one card and all it works with |

`--view` is `flow`, `relations`, `connections` or `map`. `--out` names the file, and `--theme dark` draws it on a dark ground.

## Open it in MndFlow

`npm run dev` publishes the folder as a site, with its diagrams to explore. Where you are in the app is in the page's address,
so an agent can [link to](/advanced/share) the diagram it is talking about:

| Address ends with | Opens |
|---|---|
| `?view=flow` | How work moves through the system |
| `?view=relations` | How its parts relate |
| `?view=flow#checkout/` | The flow inside one card |

The part after `#` is the card's `id`, which `mnd read` prints.
