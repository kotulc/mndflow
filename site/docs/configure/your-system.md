---
title: Open your own system
moved_from: /network/
description: Explore a folder of cards, a site, a network, or any graph of your own
---

# Open your own system

Press **Open them** at the foot of [the app](/)'s library, or drop files on its window.

| Open | To see |
|---|---|
| **A folder of cards** | The system they describe. [How to write a card](https://mndspace.io/configure/system-cards/) |
| **A file** | Cards written in one Markdown file, or a graph as JSON |
| **An address** | The system a site or a network publishes. A site with no cards opens as its pages |

Files you open stay in your browser. An address is asked for its system directly, and the site has to allow that.

## A graph of your own

A JSON file of cards and lines opens too:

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

To send someone a system, or put the app somewhere of your own, see [Share and host](/advanced/share).
