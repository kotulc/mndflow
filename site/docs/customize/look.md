---
title: Change how it looks
description: Set the colors, the icons, what a card shows and what the lines mean
---

# Change how it looks

Two files beside the cards set how they are drawn. Neither is needed: without them, cards are colored by type, or one by one where types tell nothing apart, and use the
common relations. Every tool that shows the cards follows the same files.

## Colors and icons

```yaml filename="cards/look.yaml"
color by: type                 # or tag, card, none
types:
  service: blue bolt           # a color, an icon, or both
  database: hue 150            # an exact color
tags:
  money: purple
cards:
  Checkout: green store        # one card, by its name
```

A card can also say its own, with the lines `color: blue` and `icon: store`. That wins over the file.

## What a card shows

A card always shows its name and its icon. `show` adds the rest:

```yaml filename="cards/look.yaml"
show: [type, description]      # also status, tags, parts
```

Use less for a large system and more for a small one. The details at the right say everything, whatever you choose.

## What the lines mean

Each heading in `relations.md` is a way for cards to relate. A card then uses it as a line, such as `depends on: Payments`.

```md filename="cards/relations.md"
# Relations

## depends on

description: Cannot do its work without the other.
color: red
also: needs, relies on
```

`also` gathers other words under the same relation. The description is what a reader sees in the key.

## See the choices

| Command | Lists |
|---|---|
| `npm run mnd looks` | Every color and icon |
| `npm run mnd relations` | Common relations to start from |

The tour shows each setting beside what it draws: [colors](https://mndspace.io/tour/mndflow/colors/),
[card faces](https://mndspace.io/tour/mndflow/card-faces/) and [relations](https://mndspace.io/tour/mndflow/relations/).
