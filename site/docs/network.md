---
title: Explore how things relate
description: See systems, sites, or any graph of your own as a diagram, and open any part of it
---

# Explore how things relate

The explorer draws things as cards and how they relate as lines. It opens a system, a [network](https://mndspace.io/network/) of
separate sites, one site's pages, or a graph of your own. It only reads; to change a model, use the editor.

## Its system cards

Where sites have [system cards](https://mndspace.io/network/system-cards/), the network opens as those cards. Pick one to read all
it says beside the diagram, and to light what it works with.

| To | Do |
|---|---|
| Go inside a card | Press its **inside** line, double-click it, or pick it and press Enter |
| Come back out | **Back out**, or Esc |
| Find a card | Press `/` and type. Inside a site, the site's own search finds cards too |
| See the pages in a card | Open it, or press **Pages** where it holds cards too. A card with only pages is a map of them, larger where there is more; **Links** joins those that link to each other |
| See what holds what | Choose **Map** at the top right, where the explorer is not inside a site |
| Light a type, a tag, a status or a kind of line | Press it in the key |

A dotted line means one card only names the other in passing. The address keeps your place, so you can send it to someone.

To open any site's cards, give the app its file: `app/?system=https://example.org/system.json`.

## A graph of your own

The same address takes any JSON file of cards and lines:

```json
{
  "title": "Who works with whom",
  "cards": [
    { "id": "ana", "name": "Ana", "type": "person" },
    { "id": "design", "name": "Design", "color": "purple" },
    { "id": "logo", "name": "Logo", "parent": "design" }
  ],
  "lines": [{ "from": "ana", "to": "logo", "label": "draws" }]
}
```

A card needs only a `name` or an `id`. `parent` puts it inside another.

## Its sites and pages

A network with no cards opens as its sites: each is a block, its folders and pages are the blocks inside, and a line is a
link from one to another.

Open a network's own page and choose **Explore as a diagram**. Or give the app its address:

```
https://kotulc.github.io/mndflow/app/?network=https://index.example.org/
```

- **Open a site** to see its pages, and a folder to see what it holds.
- **A name on a line** says how many links it stands for. A crowded layer shows the 24 busiest.
- **Pick a block** to see its summary and its address.

You are looking at a copy. Your own workspace is left as it was, and nothing you change here is kept. **Export** saves
the network to a file, which you can import to keep working on it.
