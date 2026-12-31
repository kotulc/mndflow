---
title: Share and host
description: Link to a system or a place in it, and run the app yourself
---

# Share and host

## Link to a system

Put the address of a site, a network or a JSON file in the app's own, and anyone with the link sees the same system:

```
https://kotulc.github.io/mndflow/?system=https://example.org
```

The app reads that address directly, so the site has to allow it.

## Link to a place

The address follows you as you move through [the app](/), so copying it is enough. To write one yourself:

| Part | Is |
|---|---|
| `?view=` | `flow`, `relations`, `connections` or `pages` |
| `#checkout/` | The card you are inside, by its id |
| `#checkout` | The card picked, in the place that holds it |

## In a site

A site made with [MndSite](https://kotulc.github.io/mndsite/) that has cards holds this explorer at `/cards/`, with
the site's own search beside it. To lead to the app at another address, name it in the site's settings:

```yaml filename="mndsite.yaml"
cards: { from: ./cards, explorer: "https://kotulc.github.io/mndflow/" }
```

Each diagram on its pages opens in place, and so does a slide drawn from the cards, with **Explore**. **Open in MndFlow** there
leads to the same place in the app.

## Run it yourself

You need Node 18 or later.

```bash
git clone https://github.com/kotulc/mndflow
cd mndflow
npm install
npm run dev        # http://localhost:5173
```
