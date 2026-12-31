# System cards

A system card is Markdown about one thing. A set of cards is read as one **system**, which every mnd tool shows: the diagram
(mndflow), the presentation (mndmap), the site (mndsite) and the network (mndfeed). The reader is `packages/cards`. How to
write a card, for a person or an agent, is `mnd guide` (mndspace's `template/AGENTS.md`). This page is what the code does.

## Reading

- A card is a name and `key: value` lines, bold or not, as bullets or not, under a heading or in the frontmatter.
- A file in a cards folder is one card. A heading in it with lines of its own is a card inside. Any other heading is a
  section of the card.
- In a README or another page about something else, only headings over a known key are cards.
- Keys have other names, such as `summary` for `description` (`ALIASES` in `read.ts`).
- A key it does not know is kept as a fact of the card. Nothing written is lost.

## Where cards live

`read_system` reads a folder the same way for every tool:

| File | Is |
|---|---|
| any `.md`, in any subfolder | a card |
| `look.yaml` | the look |
| `relations.md` | how cards may relate |
| `deck.md` | a presentation, and no card |
| `README`, `AGENTS`, `CLAUDE` and the like | about the folder; only a card written out in it counts |

## Lines

| Kind | From | Drawn |
|---|---|---|
| `said` | a relation's name as a key, `relations`, a verb such as `uses`, a link to a card's file, or a fact whose every word is a card | solid, with its words |
| `data` | the same words in one card's `outputs` and another's `inputs`, or `X to Card`, `X from Card` | solid, with what passes |
| `mention` | a card's name in another's text, where nothing else joins them | dotted |
| `link` | links from one page to another, or from one site's pages to another's | solid, with how many |

- What passes between two cards replaces a plain `uses` between them.
- A name near a card's is an error with a suggestion. A name near none is a card **outside** the system.

## Inside

- A card is inside another by a deeper heading in the same file, by its own `part of`, or because the other says it
  `contains` it. A card is inside one other at most.
- A card with a file of its own keeps its own color and page, whichever card contains it.
- Where one card holds all the rest, every view opens inside it (`front`), with that card drawn as a frame round them.

- The explorer shows a card's own cards small inside it: up to six, or five and how many more. A click on one goes in and picks it.

## Presentations

`presentation` (or `slides`, `deck`, `presented at`) names a web page that plays a card's presentation. Such a card has a button
that looks like a small stack of slides. The whole card is drawn as a stack only where there is nothing
inside it to open. One that opens has a thick border instead. The card which holds all the rest, where it names none, has
a walk through them (`deck_of`), with its number of slides. The reader makes that itself.

## Flow [#flow]

`flow_of` works out how work moves through a layer. Nobody draws it. It follows from `inputs` and `outputs`:

- A card's output joins every card beside it that has an input of the same name.
- Words in brackets say more and are not part of the name: `docs (system cards)` is `docs`.
- What goes in and what comes out, at either end, is what the card that holds them states in its own `inputs` and `outputs`.
  Where it states none that its cards know, they are the inputs nobody gives and the outputs nobody takes.
- `check` advises where a card says something goes in or comes out, and no card inside it takes or gives that.

Flow is apart from relations: it is always known, and its lines are drawn only in a flow. A relation `found in: inputs and
outputs` draws them among the relations too.

## Around a card, and as a slide

- `around` gives one card, everything a line or the flow joins it to in any layer, and what goes in or out of it at the ends.
- `scene` writes one diagram as a slide: Markdown with a `mndmap` block naming the cards (`layout: flow`, `links`, `around`, `map` or `profile`).
- A page of such slides has `system:` at its top. It holds names and never drawings, so its slides follow the cards.

## Look

`look.yaml` sets it. All of it is optional.

| Setting | Does |
|---|---|
| `color by` | `type`, `tag`, `card` or `none`. Left out, it is `type` where types tell the cards apart, else `card` |
| `cards` | One card's color, icon, or both, by its name |
| `types`, `tags` | The same for every card of a type or with a tag |
| `show` | What a card shows under its name and icon: any of `type`, `status`, `description`, `tags`, `parts`. All, when left out |

The first of these to name a color or an icon wins: the card's own `color` or `icon` line, `cards`, its tags, its type. Common
types have a usual icon (`USUAL` in `look.ts`).

## Relations [#relations]

How cards relate is up to who writes them. `relations.md` defines it, as cards are written: each heading is a relation.

```md
# Relations

## depends on

description: Cannot do its work without the other.
color: blue

## embeds

description: Shows or holds the other inside itself.
also: includes, bundles
```

| Line | Says |
|---|---|
| `description` | What it means. It is shown in the legend and under a drawing |
| `color` | The color of its lines. Left out, it takes one no other has |
| `also` | Other words for it, with commas between |
| `found in` | Lines to draw without a card saying so: `page links`, `inputs and outputs` or `mentions` |

- A relation's name is a key on any card: `embeds: Search`. A name no card has is drawn as something outside, and a near one
  is an error with a suggestion.
- A line in words that are no relation is drawn plain, with advice to change it.
- Lines worked out (`data`, `mention`, `link`) are drawn only where a relation is `found in` them.
- With no `relations.md`, the standard ones hold (`STANDARD` in `relations.ts`), and a word is a relation only where it names a card.
- Two cards related in two ways have one line, with both names, in the first one's color.

## `system.json`

What a site publishes, and what every tool reads:

| Field | Holds |
|---|---|
| `version`, `title`, `description` | `1`, and what the system is called |
| `cards` | each card with its `id`, look, `parent` and `kids`; `outside` where only named |
| `lines` | `from`, `to`, `label`, `kind`, and the `type` and `ink` its relation gives it (`types` where it is of several) |
| `legend`, `tags` | what the colors and marks mean; a relation's row has its `text` |
| `flow` | what each card gives another, as lines of the kind `data`: what a flow is drawn from |
| `relations`, `show` | the author's relations and what a card shows, for a network that joins several systems |
| `notes` | what is wrong (`error`) or could be better (`advice`), with the file and line |
| `deck`, `present`, `explorer`, `reader`; a card's `page` and `deck` | where a site shows them, from the file's own address: the deck's file, the page that plays it, the diagram, what draws it in a frame on any page; the card's page, and what plays its presentation |
| `home` | in a network's system, the card a drawing of it opens inside. `#*` in the explorer's address is all of it |

## Other graphs

- `system_of_pages` makes a system of any site: folders hold pages, and links are lines.
- `graph_of` takes any `{ cards, lines }`. A card needs a `name` or an `id`; a line needs `from` and `to`.
- With `?wide=<address>`, the explorer draws that wider system in place of the site's own. It does so where the answer comes within 2.5 seconds, holds every card of the site, and has this site as its `home`.
- The explorer opens both, so it shows any set of things and how they relate.

## Copies

`npm run release:cards` puts the reader in mndfeed, mndsite and mndmap as one file each. `npm run release:reader` puts the
diagram reader in mndsite. mndmap's copy reads YAML with the `js-yaml` mndmap already has. Change them here, then run these; add `-- --check` to `release:cards` to see whether the copies are current.
