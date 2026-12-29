# Design

**Why mndflow and mndmap are the way they are, and the rules that follow from it.** Authoritative: where another document disagrees, this one wins. Words are defined in definitions.md; what crosses packages is in spec.md; where code should live is in code-homes.md.


## Vision

**Rapid visual modeling tools for understanding complex systems.** A codebase, a document set, a piece of hardware — or a system not built yet — translated into blocks a person explores from several perspectives: the block diagram of each layer, and the section slices the explorer cuts through the same tree.

**The end product is a walkthrough of the system.** A system has many dimensions — its structure, its types, its flows, its states — each a diagram of its own. A walkthrough ties them into one narrative: an ordered thread of steps, each a view of the model focused on what that step explains, the camera flying between them and flows animating along the way, the tray telling the step's part of the story. It reads like an interactive deck, but every slide is the live model: a person may step off the thread to explore any element, then return to it. **One overview, decomposed** (2026-11-09): a system has one overview model, decomposed into smaller models as its complexity needs; **each model has one clear purpose** — a perspective such as its actors and entries, its data flows, or its deployment — and models combine into larger ones. A model shows the system's parts and behaviours by containment; **a presentation ties a model's parts together in a directed order**, stop by stop, played like a slide deck: one drawing and a camera, the narration in a caption over the canvas with the player's controls, the tray following stop by stop, opening on the overview (2026-11-12; player 2026-11-21). **A presentation is a new user's main entry** (2026-11-21): a ▶ on any chip enters it and plays; extending it into a tour of the model's dimensions and perspectives is the next direction (iteration-plan.md *Next* 2c). Its format and how it plays are specified in presentations.md. Model rules are being rewritten as the mndsite review goes (model-plan.md); nothing earlier about a model's structure or purpose is assumed.

**A system is split in two: its structure and its use** (2026-11-19). This split is fundamental; every view, tool and file sits on one side of it.

| Half | Holds | Where | Answers |
|---|---|---|---|
| **structure** | the library: definitions of the system's major components, parts and data at the scale that matters, with their attributes, ports and inheritance; **organized by containment**, drawn as treemaps | the library section and its views | what the system is made of |
| **use** | models: uses of those definitions and how they relate — behaviours, flows, paths, interactions, states — each model one use case; **relations and behaviours are their goal**, communicated through presentations, paths and diagrams | the models section, its diagrams and presentations | how the system is used and behaves |

**Translation follows the split.** An agent first finds the right scale of major components, parts and definitions and writes them as the library. It then uses tools to find relationships and draw perspectives that list the system's most important behaviours and dimensions. Last, it assembles those perspectives into a coherent set of models by use case (data flows, user interactions, paths, inheritance, states and behaviours), each told by a presentation.

**Models are composed from translated facts.** Deterministic tools read existing source and draw targeted diagrams; an agent uses them to compose models, its job to focus a person on the system's primary components and illustrate what matters most. An agent, guided by a person through the CLI, may also mock up a system and its flows before any of it is code. The apps exist to show what was translated: **displaying comes first**; rearranging, restyling and basic edits come second, on the canvas and in the tray.

| Tool | Is |
|---|---|
| **mndflow** | the explorer and light editor: read a model, then rearrange, restyle and adjust it on the canvas. Also the kit every host is built on |
| **mndmap** | the viewer: a markdown source folder read into blocks and explored. Built on the kit as shipped. Since 2026-12 also the suite's motion kit (mndflow's tours are lit by it on their own stage), the player for decks — hand-written, or a mndflow tour opened as one, and its one look (`mndmap/theme.css`), vendored into the app as a tarball |

| Principle | Means |
|---|---|
| **understanding is the purpose** | the end user is a person exploring a visual translation of a system, existing or planned. Building a model is the means, not the end |
| **a narrative through the model** | a walkthrough is data in the model, not a recording: its steps name views and elements, so it stays true as the model is translated again. Exploring and following the thread are one navigation |
| **traversable and interpretable** | a translated system is a model a person and an agent can walk: every element reachable from the map, every view named by what it answers, every relation meaning something. Like a mermaid diagram, but model-centric: many diagrams of one model, tied together. Bound to no standard's syntax |
| **translated, then shown** | models arrive from translators and agents; the apps' first job is to communicate them. Every surface is designed for reading first |
| **every view informs** | each form — map, diagram, card, tray — says the most it usefully can at its size: what an element is, its purpose, its parts and its attributes |
| **the tray informs first** | the tray presents all the focused, relevant information about what is selected, and says plainly whether it is a definition or a use. Basic edits come second: a name, a description, a style or a setting. Building is canvas gestures, and agents work through the CLI |
| **agent and data first** | every element, package, workspace and setting is JSON; a card's content is markdown. The CLI does headless what the app does, in formats an agent reads and writes. The apps call no model: agents and translators work through files and the CLI |
| **motion communicates** | data and logic flows animate along their relations, and moving between related components animates, so a person sees what moves and never loses their place |
| **no notation to learn** | the parts, what they are made of, what flows between them and what must be true is the whole base model. A standard is a translation layer on top, never a shape the model bends to |
| **rapid** | the cheapest gesture carries meaning: ten blocks in a row already say an order |
| **general** | nothing is forbidden for being unusual. Where a choice could be enforced or left to the user, it is left to the user |
| **patterns compose** | good designs and architectures are encoded once, generally, as definitions and their parts in packages, and plugged into bigger systems. **A pattern is a model** (2026-11-15; since 2026-11-20 a library definition may hold parts: its structure); the example shop uses `services`' patterns as its parts. Users and agents grow vast libraries of them; packages exist so they can be shared and composed |


## Driving concepts

Most rules below are one of these applied.

| # | Concept | In short |
|---|---|---|
| 1 | **Blocks carry meaning** | a block is a visual stand-in for a part, a system or the template of one: something with parts, data or deeper significance, never decorative. Everything simpler is a component a block carries, or notation a diagram draws with |
| 2 | **Role from position** | package, definition, usage, tree, domain and structure are read from where a block sits, never stored. `parent` is the only containment |
| 3 | **Define once, read through** | a usage reads its definition's structure one step; settings and traits inherit along one `type` chain, structure never does |
| 4 | **Few hard rules** | only incoherence is refused. Settings and traits say what a kind may do |
| 5 | **Derive, don't annotate** | layers, places, routes, roles, seats, marks and allocation are worked out on every draw. Every card is placed automatically; a user states as little as possible and chooses as little as possible |
| 6 | **A map, then one view** | the model and the library read as one treemap map of chips; a chip entered shows its own view alone, and moving between them moves only the camera. The library defines concepts and shows where they are used; the models are where they are composed and drawn. Zoom only zooms. A projection returns data, never elements |
| 7 | **Navigate, then focus** | a click on a room, the explorer and the arrow keys select a room; selecting it focuses the canvas on it, the camera flying there, the rooms around it kept, never dimmed. One navigation for both apps |
| 8 | **Data in, data out** | in a session the log is the truth; a file is state, never history; everything is JSON |
| 9 | **One rule, one home** | dependencies run one way, only core closes a set, apps bind ports and add no behaviour. A rule written in two places has no home |


## The model

**Simple, general rules** (2026-11-05): a special case is a defect in the model.

- **a block is a concept**: a compound concept, an abstraction or a grouping; never a position, a label, a count, a fold or an anchor for something else
- **a view never writes the model**: what a view folds, numbers, merges or lays out is the view's, worked out when drawn
- **no self-reference**: nothing is drawn by a child pointing back at what holds it
- **one rule per behaviour**: a special case is either generalized into the rule or removed

### Elements

**Four categories, each with one place in the explorer and on the canvas.** **Blocks** list in the explorer as the map draws them (2026-11-05: the models list the map's tree, leaves included); notation and components live inside the room that holds them.

| Category | Is | Explorer | Canvas | Model meaning |
|---|---|---|---|---|
| **block** | a part, abstract or concrete, a system, or a definition (its template): `block`, `reference`, a diagram kind, a behaviour; and `folder` and `grid`, blocks that arrange what they hold, by their traits | a row where it holds blocks (a room), opening it focuses the canvas on it; one holding nothing lists in its room's contents, in the tray | a card; a room its own drawing scaled into its slot, a card listing what it holds while too small on screen to draw it | yes; a folder and a grid none |
| **relation** | a join between two blocks: a data flow, a dependency, an association. `line` and its subtypes, and `tie` | under the block carrying it | a line | yes; a tie none |
| **component** | defined once in a package's library and carried by blocks as data, never drawn alone: interfaces, attributes (defined by types), tags, constraints | its registry, one per kind under each package in the library; never a row of its own | inside its card — a table, chips — interfaces on its wall; a registry opens as a treemap | yes |
| **notation** | what a diagram draws with beside its parts: the annotations every kind has — `note`, `label`, `group`, `region`, attached by a tie — and the marks a flow or state machine adds — `start`, `end`, `decision`, joined by lines | none; its definitions list | drawn on one layer | a mark's, yes; an annotation's none, but the tags its name gives its members |

- **a layer is the inside of a block**: its parts, the relations among them, and its notation, drawn as its **room**. Layers follow composition — system, subsystem, part — never organization
- **a room is any block that holds blocks**: a package, a folder, a grid, a diagram, a part such as *Payments*. One concept to navigate, list and edit
- **composition looks through folders and grids**: a block in a folder or grid in system S is a part of S. A folder never makes a layer; a grid opens onto its allocation, a view of what it arranges, not a layer of its own; a group and a region never make one
- a relation is carried by the block whose layer it sits on. **A `tie` is a relation kind with no model meaning**, attaching a note or label to what it describes; every other relation means something
- **storage is not category**: everything with a place on a layer is stored in `blocks` and held by `parent` — a folder, a grid, a note and a group included. What it is, is its kind's category

### Placement

- a definition never sits inside a definition; it may sit in folders and grids however deep and is still a tree of its package
- a usage may sit in a domain, as a tree of its own
- folders, grids, notation and references may sit anywhere
- no block contains itself: the tree terminates

### Organization

- **`parent` is the only containment.** A block's parts compose it; what a folder or a grid holds is arranged by it, and is still a part of the nearest block above
- **a folder is a room** like every room, packed. It holds anything — definitions, usages, documents — and never makes a layer of composition
- **selecting a room in the explorer focuses the canvas on it**
- a grid opens onto its allocation (*The grid*)
- **the explorer lists what the map draws** (2026-11-05): the models list **the map's own tree** — a row each box, chip and tile, a block holding nothing included, every box its own row (2026-11-05: *A › B* merging removed, on the map too); a block holding a behaviour is a box with the behaviour inside it, as with any diagram it holds (2026-11-06). A reference lists nothing under it: what it shows lives elsewhere. A grid's header blocks never list: the map draws them as strips. **The explorer lights only what is picked**, and on an entered layer the rows it draws wear a faint wash, grouping what is in view; never on a map, which draws nearly every row (2026-11-06). Notation never lists, though its definitions do; what a group or region holds lists at its level. **The map draws like any layer, or set of layers, flattened** (2026-11-06): a group is layer-local and never a row, but the map draws its panel round its members
- folders organizing what is not structure (definitions, documents) is this app's convention, never a rule
- a definition always draws as a card; its structure is listed in the library and drawn through its usages
- the layer a block draws on is its nearest ancestor block: folders, grids and regions are looked through. A group holds nothing, so it is never in the way
- deleting a folder, grid or region deletes what it holds. Deleting a group takes its tag off its members; they stay

### Notation

**Notation is what a diagram draws with beside its parts**: the annotations every kind has, and the marks a flow or state machine adds (*Relations*). It is drawn and edited on the canvas only and never lists in the explorer — its definitions do, in base's `notation` folder. **A region is a camera stop**: the canvas may focus it, as it focuses a room; a group never is. **Annotations explain or organize one layer**:

| | Content | Draws as | Attached | Tags |
|---|---|---|---|---|
| **note** | a markdown body | a card, the `document` face, its words also in the tray | free, or tied | never: it is prose |
| **label** | one line, a name | text only, the `text` face: no border, ground, icon or marks; one unit tall and exactly as wide as its words, so a tie meets them | free or tied, placed with what it is tied to, never on a line or across a region's heading | what it is tied to |
| **group** | a name | a panel round its members, no rim | gathers them, holding nothing | the blocks tagged with its name |
| **region** | a heading | a band of its layer, in order: its heading over a rule | encloses its members | its members |

- **an annotation's name tags its members**: a region's members are those it encloses, by `parent`; a label's, what it is tied to. **A group's members carry its name as a tag** — said in each member's `groups`, apart from its finding-tags, so a domain tag of the same spelling stays a domain tag: grouping is tagging, never enclosure, so a block keeps its place in the tree while it joins any number of groups
- a region holds blocks of the layer it sits on; a group gathers them, wherever they are filed. A block dragged into either joins, dragged out leaves: out of a region for the layer, out of a group by losing its tag
- **groups may nest and overlap, and may cross regions**: nesting is derived from members, never stored; the panel is drawn round its members wherever they landed
- **a region takes its place in reading order**, as any block does; its members are laid out inside it
- **a diagram dropped into a region does not draw open**: it lands as a reference, a card like any other in the band
- **typing into an empty grid cell or header labels it**: plain data on the grid, never a block (2026-11-05)
- a note is its own block: a tie joins it to any number of blocks, and `note:` in a file is shorthand for one. It is placed with what it is tied to, its tie a line the layout reads (*Perspectives*)
- **a tie runs from an annotation to what it describes** and means nothing in the model
- **a region is made from a selection's menu, or empty from the layer's** (its room's right-click menu)
- **a group or region turns into a room** on request (*turn into room*): retyped to a block. A region keeps its members, which already hold by `parent`; a group's members move under it and its tag goes. **Make room** wraps a selection in a new block in its room

### Components

**A component is defined once in a package's library and carried by blocks as data.** It has no layer and never lists in the explorer as itself: a block is a part, abstract or concrete, and may have layers and children; a component is what a block carries. Read and edited in the tray, and inside a card: its table, its chips, its wall.

| Component | Its definition, in the library | Its use, on a block | Drawn |
|---|---|---|---|
| **interface** | an interface definition: what it carries, its look | a port: name, flow, seat | a seat on the block's wall |
| **attribute** | a **type**: an enum or an alias, its format or unit, its look | a field on a definition, a value on a usage | a row of the card's table |
| **tag** | a tag: a word and what it means | a tag on a usage, a line or a definition | chips |
| **constraint** | a rule: the values a block must answer, and on a line those its ends must agree on | applied to a block or a line, by id | a chip; advice in `review`, never a refusal |

- **not components**: a **behaviour** is a block — it has a flow or a sequence to open (*Behaviours*); **traits** are the engine's table (*Kinds and traits*); **records** are values; **settings** are a definition's
- **a component definition is defined, extended and styled as a block definition is**, and resolves the same way: one chain, nearest first, read by **one resolver** over block definitions and library entries alike — never a second rule. An entry's `type` names another of its kind; extending nothing, it extends its kind's base — `attribute`, `tag`, `interface` or `constraint` — so a tag's colour is its own, else its parent tag's, else base `tag`'s
- **the tray's components tab lists everything a block carries**, a band per kind — attributes, ports, tags, constraints — each port and tag in its definition's colour; **every kind shows, empty or not** (2026-11-05), so each element reads the same
- **a port is data on any block** that *has ports*, keyed by id so a line's end can name it; a usage also wears its definition's, read through (*Interfaces and lines*)
- **a registry is the one place a package's components of one kind are gathered**: its **entries** — the component definitions — and their **uses**, where each is carried. Worked out from the library, never stored; one per package per kind, listed under its package in the library as a block is
- **a registry opens as a treemap**: each entry a tile as large as its uses and as warm as them, in the box of its **home folder** — the folder holding most of its uses — under *[multiple]* where none holds half, and *[no uses]* for the rest; a lone box is left out, the frame saying as much. A block laid in a treemap reads on a plain ground, its definition's colour on its edge. **A tile's name is never cut short**: it wraps, a narrow tile writes it smaller before breaking a word, a tall narrow one reads it upright, and a tile too small for its corner drops it. **Opening an entry zooms into it**: the blocks carrying it, each as large as its uses there, in the boxes of their folders; the camera flies from the tile to its room and back. A block there opens as anywhere
- **the tray reads a registry two ways**: a **matrix** — the blocks using any entry down the side beside their folder, the entries across, a square per cell as warm as its count, a readout line saying in full what the pointer is on — and a **list**, one row an entry. Below three entries it opens on the list
- **tags are for finding things**: words a usage, a line or a definition carries in `tags`, for search, filters and lookup. A new tag is filed in the workspace's own tags
- **the tray groups tags by source**: stated on the element, carried from its definition, and one group per annotation giving it (*group: Billing*). **Every tag is removable**: a stated one leaves the list; **one an annotation gives removes the membership**, never the annotation — the block leaves the group or region for the layer, or the label's tie to it is deleted. A label left with no ties stays as free text

### The grid

**Pure allocation: a lattice whose cells hold blocks, and the one place a position states meaning.** A cell address along the reading direction is an order, and a header is an allocation — both stated rather than guessed. A grid carries nothing special: an extent, header lines, merges and **labels**, and blocks seated in its cells.

- outside, a grid is a card like any other; opened, it draws its **allocation view**: a frame of card-sized cells, with narrower header lines along its edges, and the relations between what sits in them as stored. **A swimlane is a grid read this way**: participants as columns, phases as rows, steps in their cells
- every grid has a header row and a header column; opened, each header is its line's tab: pointing at it lights the line, a click picks it, and the right button offers what may be done to the line
- a cell or header holds one block. Two sharing one leaves *what is allocated here* without an answer. A grid's member always sits in a cell. **A block sits in a header only where it stands for a concept** — a lane's service, a participant, an environment — never to name its line
- **labels are plain data on the grid** (2026-11-05, `grid.labels`): a row's on the header column, a column's on the header row, a cell's in the body. **Typing into an empty cell or header labels it**; typing nothing takes the label off. Unlabelled, rows are numbered and columns lettered (1, 2, 3; A, B, C). A file says a label as a word in `rows:` or `cols:`, a header block as a block. A header is a role from position, never stored
- **a label tags what it covers**: a block in a cell carries its row's, its column's and its cell's labels as tags, derived and never stored on it (*grid: Pick*); it loses them by moving to another cell
- double-clicking a cell or header opens the block in it as anywhere, or names a new one in an empty cell; right-clicking a cell makes a block in it; dragging a block onto either seats it there
- any block may sit in a cell, folders and grids included; it draws as a card, compact in a header
- a block dropped on a grid's card from outside takes the next free cell in reading order, adding a row when none is free
- reading order is left to right, then down
- the frame grows and shrinks by its handles, as a grid on a layer does
- relationships enter and leave a grid through its interfaces, as on any layer
- removing a line moves what it held to the nearest spare cell on its side; what has nowhere to go leaves the grid for its layer
- allocation is derived, never stored: a body block is allocated to what its row and column headers stand for, and to every folder, grid, group and region it sits in
- records — rows of values answering a definition's attributes — are not a grid's: they are a collection's (*has records*), or usages

### Types and read-through

- **`type` is one chain**: on a usage, what it is; on a definition, what it extends. It names one above: never itself, never one that extends it. Refused at the gesture; `isa` guards loaded files
- a chain ends at a root: `block` for blocks, `line` for relations. **Every other base kind extends one** — `model`, `reference`, `interface`, `folder`, `grid`, `note`, `label`, `group` and `region` extend `block`, `tie` extends `line` — and lists only the traits it keeps. A definition extending nothing extends `block`, and reads as it does
- own values only: inherited values are resolved on read, never copied
- precedence, per link of the chain, self first: its own settings, then the traits in force where that link states them. Nearest wins
- a trait confers the settings the engine grants it, and nothing else
- **a stated list replaces its chain's**: `traits` and `tags` are two lists, and an element or definition stating one states every entry it keeps; unsaid, it carries the nearest list stated down its chain, whole. An empty list says none. There are no drops
- structure is a definition's own and is never inherited; **interfaces are**, as attributes are: a subtype and every usage wear the interfaces its chain declares, each edited where it is declared
- a usage reads through one step: its type's own structure, never a chain
- edits go home: changing a part through a usage edits the definition that owns it
- **a definition never uses itself**: no usage typed by it, by exact type, at any depth of its own structure (`D` may hold an `S` where `S extends D`). Refused at every gesture that makes or retypes a usage; reported by `review` in loaded data. Checked directly only, for now: `D` holding an `E` that holds a `D` is not checked

### Kinds and traits

- **`base` enumerates the kinds the engine treats differently, and stays minimal**: blocks `block`, `model`, `reference`, `folder` and `grid`; the outside, `actor` and `external` (2026-11-13: what a context draws across its frame); the diagram kinds extending `block` (*Diagram kinds*); notation — the annotations `note`, `label`, `group` and `region`, and the marks `decision`, `start` and `end`; relations `line` and `tie`, and those a kind draws with, `association`, `composition`, `aggregation`, `dependency`, `message`, `reply` and `transition`; the components `attribute`, `constraint`, `interface` and `tag`, the roots their definitions extend — each its own hue, never made a block of their own. Kinds are data; engine modules are `block`, `reference` and `interface`, and the engine draws an interface on its block's wall
- **traits say what a kind may do, and absent is a no**: a capability nobody grants is refused at the gesture. The base kinds carry the traits that make them what they are
- **traits are what the engine does**: each names one engine-supported function, *has X* for a capability granted — *has parts*, *has values*, *has records*, *has ports*, *has head*, *has tie* — *is X* for what sort of thing it is — *is model*, *is group*, *is grid*, *is region*, *is reference*, *is interface*, *is behaviour*, *is tie*. Names follow (`has_parts`). **Traits are an engine table, not definitions** (core `types.ts` `TRAITS`): a definition lists them by name, the tray offers them as chips, and no diagram draws them. Each carries a description and **grants the setting the engine reads** — *has parts* `allows.holds`, *is group* `holder.panel`, *is reference* `block.module`, *is tie* `line.module: tie` — never matched by its id. What only changes how a card draws is a setting, never a trait
- **a kind says what it is in traits and settings, not in engine code**: `reference` lists *has ports* and *is reference*; `tie` lists *is tie*, whose `line.module: tie` the engine reads to draw it straight. **A kind's look is its own settings** — `style` and `card` — written in its definition
- a trait grants a capability whole. **Asking what values must say is a constraint**, a component (*Components*). Limiting a capability to definitions (`allows` lists, `degree`, `ends`) stays settings, to be reworked
- which arranging block or notation a block is: a folder by its base; a group or grid by its *is group* and *is grid* traits; a mark by the nearest `start`, `end` or `decision` in its chain
- a capability is added to or removed from a subtype as a trait, easily and visibly: its definition lists every trait it keeps. **Traits are a definition's**: a usage and a line carry their definition's. Stored by name in `traits`, never a tag
- **a collection is a block with *has records***: it holds many records of one type (`records.of`), drawn as a table on its card. A queue, a table or a store is a package definition carrying it. **Records are values, never blocks**. When flows are simulated, a flow in appends a record and a flow out reads one
- `note` lists *has values* and *has tie*; its settings give it the `document` face and a height of its own
- **styles are settings, and settings live on definitions**: how a card draws is its definition's `style` and `card`. A usage sets none, and has no settings tab; a file that gives one settings is told so, and they are dropped (2026-11-06: no exception; `layout` is gone). There are no style tags
- relations hold no structure
- `base` is filed in folders: `blocks` (`block`, `reference`, `folder`, `grid`), `diagrams` (the kinds), `notation` (the annotations and marks), `components` and `relations`. **Each definition is a file of its own**, `packages/defs/src/base/`, collected into the package file the kit ships
- **a relation definition says what a line describes, never its name**: which way it points is the setting `line.dir`, inherited down the chain like any block setting and overridable on the line. **A line's name is its own `name`**, as a block's is, and decides nothing; **unnamed, it draws no word**, never its definition's name: its look says what it is. A sequence's message is the one exception, reading the step it reaches, since a step draws as its bar. A name that means something is a relation definition
- **two blocks are joined once per relation type**: drawing a line where one of that type already joins the same ends draws no second line; the line already there takes the new way too, so a line back makes it point both ways
- a **tie trait** ties a block made from, or dropped on, another block to it, on the same layer. Made on its own, it ties nothing
- one name space per package: a type, a tag and a definition never share a name
- a reference points at what it stands for, and nothing points back. It stores `type: "reference"` and its chain carries *is reference*, but **nobody writes the type** (the user, 2026-11-21: references were over-used and over-written): **`of:` alone** says what a block stands for — naming a definition it is a **usage** typed by it; naming any other block, a **stand-in** for it; a kind's default (a sequence's participants, a swimlane's lanes) does the same for a bare name. A gone target reads missing and is kept. What a reference's card draws as is resolved once, in views `through.ts`

### Interfaces and lines

- **an interface is a component of its block, its boundary: a port, data on the block**, keyed by id: a name, a flow (`in`, `out`, `both`; absent is both), and its type — an **interface definition** in the library, or a data definition it carries (2026-11-14: a data port, e.g. `Config`; docs/diagrams/dataflow.md), defined, extended and styled as any component definition is, with its own settings, values and tags; what it carries is said there. Drawn on its block's wall, it holds nothing, has no layer or frame view of its own, and never lists in the explorer
- **any block may have its own interfaces** where its kind *has ports*, a usage of a base included. A usage also wears its definition's chain's, read through; each is drawn as `block/port`; an edit to one goes home to where it is held
- **auto or placed**: an interface with no `side` and `at` is auto: on every draw it sits on the face most of its lines look out of, at the free seat nearest the middle — the middle itself while no line meets that face. One with both is placed: it keeps its seat, the middle included, and no line lands there
- **a line leaves the middle of the face looking at its other end**: every line on a face shares that anchor; where a placed interface holds the middle, the anchor is the free seat nearest it. Placing an interface is the only way to move an end
- **a run goes round cards**: square, round every card and note it does not end on, with the fewest bends; boxes, rooms and grids are never in its way. Lines sharing an anchor share a trunk and branch where their ways part. Where seats are ours, the path is the router's: an end never leaves its seat or its face
- where the router is not loaded (the CLI, tests), a run is straight or one Z, under cards: lines sharing an anchor run as one trunk to a fan point, halfway across the gap to the nearest card they reach, and split there
- **libavoid routes every line across a layer**: a line may cross a later band, and a line into a group does not reshape the group. Crossings, line words and a sequence's self-message draw as they are; a transition shows its name, never its event, guard or action
- **several lines between one pair overlap** unless an interface is placed to part them: separate seats are always stated, never worked out
- **a line to a box meets it straight across**: a box drawn round others — a room, a group, a folder, a region — is met straight across from where the other end leaves, wherever that lies along its wall; else at its anchor
- **in an internal view a line ends at the frame**: it leaves the card's face nearest a wall and runs straight to it. The layer's auto interfaces sit straight across from the card they link; a placed one keeps its seat, and its line may Z
- **a tie has no anchor and no end mark**: it runs straight. Where a note sits directly beside or below its card, the tie crosses that gap straight, each end at the free slot nearest the middle of where the two edges overlap. Where the note sits off a corner, it keeps that corner — the distinctive tie — and the card meets it at the free slot nearest the note. A tie to an interface meets a corner of that interface. It is never routed. Overlapping cards draw no tie. **A tie draws above every card**
- a line's name sits beside its own longest leg that keeps it clear of every card — above or below a level leg, right or left of an upright one — never on a shared trunk; where no leg is clear, above or right of the longest. Too wide for a level leg, it reads upright across it
- **gaps make room for lines**: an entered view is laid with each line a seat from the next and from the cards, so a gap widens by the lines it carries, and cards in one rank two units apart; libavoid routes in the room made. Lines sharing an anchor branch apart once their ways part
- **a block's hops light, one each way** (2026-11-04, superseding a behaviour's whole path): any block, hovered or picked, lights what reaches it and what it reaches — its lines with one end inside it and the other outside, and every behaviour's steps into or out of it — the far ends lifted to what the view draws. **A line to its holder's own port is followed through it** (2026-11-06): it reaches what that port's lines reach outside the holder, and nothing where none do; **a hop never joins a block to what holds it**, drawn round it already. Every other card and line dims, keeping its colour. Hover shows it while the pointer is on; a pick holds it, and on a map the camera fits it and everything a hop away. **A map lights no hops** (the user, 2026-11-22): a treemap is containment alone, so a pick there lights the chip and what it holds; what follows is a layer's. ~~**On a map a hop is one leg, chip to chip, the direct way** (2026-11-07): straight where the two face each other, else one bend, always leaving its chip's outer edge on the side facing the other end and never running back through it; it may cross chips in its way. **On a map the legs are the map's links** (2026-11-18, docs/design chip.md *Lines between chips*): gathered once, said in words at each chip's foot at rest, never drawn there; a hover or a pick lights those same legs, named on hover only (2026-11-22: pills and badges retired); the holder's own line out of a port followed through joins nothing more.~~ **The path walk retired** (the user, 2026-11-22): presentations carry a reader along. ~~**A block owning a path is where a walk starts**: it wears a small ▶ before its name, and picking it offers *walk its path*; walking lights one hop a step, said in words (*6 / 12 · main calls App*), the camera fitting both ends. Nothing is numbered~~

### Relation ends

**A relation's ends are data**: what each end means, said by the relation definition and read down its chain (`def.ends`), the line narrowing it (`ends`).

| End property | Values | Drawn on a class or entity diagram |
|---|---|---|
| **multiplicity** | `1`, `0..1`, `*`, `1..*`, `m..n` | words beside the end; a crow's foot on an entity diagram |
| **role** | a name | words beside the end |
| **ownership** | `none`, `shared`, `composite`, said at the owner's end | a hollow diamond, a filled one |
| **navigable** | yes, no, unsaid (read as both ways) | an open head; a cross on the line half a unit in from that end; nothing |

- **a line says multiplicity and role**, as a usage answers a value; ownership and navigability say what the relation is, so only a definition says them. A line wanting others is another relation type, made by an explicit gesture, never minted
- **navigable is not direction**: `line.dir` is a flow's or a dependency's way. A view draws what it is about: the class and entity diagrams draw ends, the internal and sequence views `line.dir`. `line.from_arrow` and `line.to_arrow` override either
- **two definitions may relate** — an association — and two usages may. **A definition and a usage never relate**: a template and an instance; a tie joins anything. A line between definitions states the association; it is never copied onto their usages
- **no line is derived**: a view draws stored relations only. An attribute typed by a definition shows its type and draws no link. The one exception, kept for now: the class diagram draws *extends* from `type`
- **notation lives in base beside the kind it serves**: `association`, `composition`, `aggregation` and `dependency` for class and entity diagrams; `message` and `reply` for sequences; `transition` for state machines, named by the event that fires it; `decision` for flows; one `start` and `end` shared by flows and state machines. A flow's steps join by plain `line`
- **notation draws as its mark**, by `card.shape`: `decision` a diamond, its name inside; `start` a dot and `end` a ringed dot, one unit across, their names said on hover. **A notation definition is a card like any other**: its mark and face are its usages' alone, so it draws outlined faintly, as a relation definition does, wearing its mark as its icon. **A kind may cast its parts' shape** by `diagram.shape`, as `diagram.cards` casts their face: a state machine's states are `round`, slightly rounder than a card, never a pill. A group on that layer passes it through; a diagram nested deeper casts its own
- **a second line between the same two cards runs round them**, its ends on the faces a quarter turn from the pair's, so a state machine's back transition and its word stay clear of the first

### Diagram kinds

**A diagram kind fixes what a block's layer draws: its view, how it places its parts and its icon, and the one question it answers.** **One kind per block** (2026-11-06): the kind decides how its parts relate; a second view of the same parts is never a block of references, and a behaviour (a sequence, a flow) is a related block of its own. Shipped in base, each extending `block`. **A plain `block` is none of them**: a leaf, free to become any kind.

| Kind | Answers | View | Placing | Behaviour |
|---|---|---|---|---|
| **context** | what a part is made of, its ports, and what is across them (2026-11-13, merges `internal`; docs/diagrams/context.md) | internal | context bands | |
| **flow** | what moves through it | internal | layered | yes |
| **dataflow** | where one datum comes from, what changes it, who reads it (2026-11-13; docs/diagrams/dataflow.md) | internal | layered by rank | |
| **mapping** | what goes in, where it lands, and what to know about it (2026-11-13; a generic records table, docs/diagrams/mapping.md) | records table | | |
| **state** | how one thing changes | internal | layered | yes |
| **sequence** | who talks to whom, in what order | sequence (a grid read as time) | | yes |
| **swimlane** | who does what, in which phase | allocation (a grid read as lanes) | | yes |
| **class** | what its types are: an object's fields and methods | class | | |
| **entity** | how its data is stored | er | | |
| **tree** | what holds what, and where the weight is (renamed from `treemap` 2026-11-13) | internal | treemap | |

- **kinds are flavours of a few base views** (2026-11-11): the layer, the grid, types and the treemap; a diagram tool makes one kind, the same base view with its own semantics and annotations (sequence and swimlane over the grid). The kinds, their tools and their surface are being re-documented, one file each, in docs/diagrams/ and docs/tools/; the table above is reconciled with the tools in the diagram kinds pass (context, dataflow and mapping have tools but no kind yet)
- **each pair is two kinds**, flow and state, sequence and swimlane, class and entity: each its own visual language and function
- **a block's kind is the nearest its chain names**; a plain block holding parts, its own or its definition's, reads as `context`. Derived, never stored beside its type
- **a diagram holding parts keeps its family**: kinds that hold alike form a family — **layer** (context, flow, state, tree: parts and lines), **types** (class, entity: references to definitions) — and a block moves freely among its family's kinds. `sequence` and `swimlane` are each their own: their cells would carry over, but not their meaning. An empty block, or a plain one, may become any kind; a plain block holding parts reads as `context`, so may become any layer kind. A definition alike, by what it extends
- **a diagram earns its place** (2026-11-14): at least 3 steps, messages or states (a default floor); below it, its owner's chip says it. An overflow cut into a sub diagram keeps the floor on both sides (docs/diagrams/README.md)
- **a kind's placing is fixed** (2026-11-06): its definition's `diagram` setting — `view`, `placing` (`layered`, `treemap`, else packed), `cards` and `shape`, the face and shape its parts take where theirs say none — never a block's own; nothing is chosen. **There is no `layout` setting**, and no `page` placing. **A model never says its own `diagram`** (2026-11-07): it draws as the `model` kind says (what that is, open again 2026-11-09); one it writes is dropped at the door and refused by the look action
- **a treemap draws containment, never lines**: each block as large as what it holds, nested in what holds it
- `sequence` and `swimlane` extend `block` with *is grid*; `grid` stays a plain arranging block
- a diagram's parts may be plain blocks: placeholders made as it is edited, typed or referred once it is fleshed out

### Behaviours

**A behaviour is a block's method, and its layer is what does it.** A block of a behavioural kind — `flow`, `state`, `sequence`, `swimlane` — is itself a behaviour (*is behaviour*), so the diagram it draws is its kind's view.

- a class card lists its behaviours after its fields, each by its signature, **read from its interfaces**: its in-interfaces are its parameters, its out-interfaces its return, each typed by its interface definition — `name(param: type): type`
- behaviours list in the explorer as the blocks they are, under their owner; a usage's are its definition's, read through
- a behaviour is its own diagram: its card is not drawn on its owner's layer
- **a box groups, never behaves** (2026-11-07): a behaviour inside a region or a folder is a behaviour of the block whose layer the box is on, so that block owns its path and wears ▶; a box has no behaviours

### Attributes and types

**A definition declares attributes; a usage answers them.** An entity is nothing new: a definition with attributes, as an ERD or a class draws one.

- an **attribute** is a definition's own: a name, a `type`, and what it may say beside — `key` (`primary` or `unique`), `default`, `unit`, `many`, `optional`, `note`, and any other property kept as written. Inherited along the chain, nearer replacing farther by name
- a **value** is a usage's or a line's answer to an attribute, by name. Its type is the attribute's, never stored beside it. A usage may answer names nothing declares, as its own
- **forms are the engine's**: `text`, `number`, `flag`, `link`, `choice` — how a value is edited. A closed set, never blocks
- **a type is a component**: a named, reusable data shape, stored as data in its package — an **enum** (`Order status`: the `choice` form and its options) or an **alias** (`uuid`: the `text` form). **An enum with methods or fields is a class**: a block definition
- **an attribute's `type` names a form, a type, or a block definition**. Typed by a block definition, it is a link: a foreign key, drawn as its type only. The relationship is a stored line between the definitions
- **used by** is derived for every type and entity: the attributes and usages typed by it, as allocation is
- what round-tripping needs beyond `many` and `optional` — maps, unions, generics — is added to types only as a translator needs it

### Definitions and packages

- a package is a root block. `base` ships with the kit, the workspace's is editable, any other is frozen (read only)
- a definition is named; new definitions land where the user is
- removing a used definition is refused. `base` and the workspace are never removed; a used package is not removed
- a new workspace is its root and one empty model named `Model`, so the models are never empty. Groupings are the user's
- **no special blocks**: the workspace root is a package root like any other; only its id is reserved
- **definition side and structure**: a package root, a definition, or a folder reached from its package root through folders alone is on the definition side; every other block is structure. A definition-side folder may hold both
- **a model is a definition with *is model*** (2026-11-15): it may extend any block kind in scope (`services.service`), drawing and answering as that kind; base `model` is the plain model, extending nothing else. **A diagram file in no other file's block is a model** of its package; one inside another file's block is a part of it. Its parts are usages, as any definition's are, and it is the one thing drawn on directly. A package ships zero or more; an imported package's are shown and read only. **A model is one model**: there is no second instance of it, only uses of it as a part inside other models, which is how patterns compose
- **the library holds structure** (the user, 2026-11-20, replacing *structure lives in models* of 2026-11-15): a library definition — a file typed by a package's kind, as `code.component` — may hold parts, its containment; it is never a model and draws in the library's treemap. A model holds its own parts too, and its uses read them through; a model is a file typed `model`, a diagram kind or a model of a package. A definition holds no diagrams: it says what a thing is (extends, traits, attributes, ports, records, settings, parts). A part's diagrams sit under its use in the model. Nothing is copied
- in mndflow everything drawn sits in a model; a usage outside every definition (mndmap's documents) is a host's, listed by its own chain
- **a definition without parts is JSON; what holds parts is YAML** (2026-11-15, amended 2026-11-20 by *the library holds structure*). Every package, `base` and `markdown` included, is a `.json` file of definitions and its named components — types and tags — written by translators, the editor or an agent, never by hand. A library definition holding parts (`define`'s components and modules), models and their diagrams are YAML files beside it (*Diagram files*); a package may also hold a tree of markdown files, each a usage. Hosts keep only the id constants their code reads
- **every import is a package**, frozen; new definitions are made in the workspace only
- a package is the smallest unit of export; there are no subtree files
- a package is authored as a workspace and exported as a package: its root and ids prefixed with the package's name
- importing a package adds it, frozen, beside the workspace. A package whose ids clash with one loaded is refused
- **the workspace may restyle an import** (2026-11-19): its root's `overrides` give an imported definition a look (`"code.component": {"style": {"hue": 30}}`), keyed by name or id, read before that definition's own settings, so every use and extension without a look of its own shows it. The import stays frozen and shared
- **which packages show is said, and toggled** (the user, 2026-11-21): the workspace says which packages its maps draw by default — its own always, an import only where it is said shown (`base`, which takes much room and attention, hidden unless asked) — written when the workspace is made by the CLI or an agent, as its root's `shown` (`"shown": ["services"]`, packages by the name they are imported by). A viewer shows or hides any package from the explorer's eye on its library row, overriding the default for that viewer only, never writing the file. A hidden package still resolves every name; it is only not drawn
- **the packages' order is the user's** (2026-11-21): the workspace root's `package_order` lists them as arranged, by dragging a package row in the explorer; unsaid, `base` first, imports by name, the workspace's own last. The explorer and both maps follow it
- **imports are explicit**, as Python's `import services as svc`: a package's `imports` maps each package it imports to the name it is written by in it (`{"services": "svc"}`, or `{"services": "services"}`). Its definitions may extend theirs; its models use them. Every definition, folder and import name is unique within the package's scope
- a workspace file carries the packages it uses (all but `base`), so it is whole. A file naming a definition it does not carry is refused
- a relationship belongs to the package it is written in. An export keeps one with an end inside and the other in a package it uses
- the file schema is `1.0` and is not incremented until the model settles. The door never migrates: a schema change re-saves the samples
- mndflow reads and writes only package and workspace files; a host's session state is the host's


## Perspectives

**The models and the library read as one map; a block is entered from it.** The map is a treemap of the side the explorer lists, following the explorer's tree: what holds things as **boxes**, what is entered as **chips**. **A chip is its card at map scale**: as large as what it holds or what it shows, it wears its kind's icon, says its facts and previews the first thing it has. **Entering** a chip shows its own view alone: the camera flies into the chip until it fills the view, and the view fades in there. Nothing either works out is stored.

- a **projection** draws the slice the sections hold, from one layer. Read-through, flatten and layout are applied in it
- **the models' map is a forest and stops at diagrams**: every loaded package holding a model is a box, imported ones included; under it the folders on the way, then each model and what it holds. A model holding diagrams is a box of one cell for each block it holds, else a chip. A diagram is a chip, as large as its blocks, lines and interfaces; a diagram holding diagrams is a box of one cell for each block it holds; a reference is never a box, but a tile in its diagram's chip; a group is a panel over its members' tiles, never a box; every box is its own, nested plainly, never two drawn as one (2026-11-05). A double-click enters the nearest diagram, the block clicked picked there. Notes, labels and relations are not on the map: they count in a chip's size. A diagram chip's well shows its blocks as a treemap, never its structure or drawing (2026-11-16). **The library's map** is as shallow: packages and folders as boxes, each definition a chip edged in its own colour, its well its parts, its counts saying its uses (*the library is the map's other side*, below). Nothing is made or moved on a map
- **a chip is a card's header over a well** (2026-11-16; docs/design/chip.md holds the rules): the header cards and chips share — its name, a meta line (kind · ▶ presentations · counts · attributes · seats in/out · tags, items dropping whole) and its kind's square icon at the right, as tall as both lines — then what it holds as a quiet treemap. **Three kinds of cell by fill and border**: holds parts (a plain recess), a diagram (its well framed in its hue, a *diagram* tab on the frame), a leaf (no well, its colour's left accent); actors an outline in their colour, externals a thin semi-transparent border, no colour. **A chip is never rounded** (the user, 2026-11-21): only an actor's card is
- **order is explicit, never weight or alphabet** (the user, 2026-11-21): a map's siblings, a model's sub-models and a section's packages sit in their said order — a file's order prefix (`1-receive-ping.yaml`, by number), else its place in the list holding it — and a package's overview model (`overview.yaml`) first. The treemap sizes by weight but never reorders by it
- **a model entered is framed** (the user, 2026-11-21): a sub-model's view (models › healthchecks › Overview) draws its frame, as a context does — its own parts inside, what is across (actors, externals, sibling models) outside, joined to the frame's walls by the lines that cross it
- **one representation at every zoom** (chips 2026-11-08, cards and lines 2026-11-15): nothing comes or goes with the zoom. **Whatever is decided is decided from the laid shape** — which boxes close, which children are named, whether a header takes one line or two — never from size on screen; zoom only fades detail. **A chip's text scales with the drawing, its name growing with its cell** (about 11–20px), so large parts read from far out. **Text is never turned** (2026-11-16). A card shows its name, meta, table and body at every zoom, its text never held larger than laid; a line shows its anchors, name and ends' words by its laid length. **A chip never draws like its diagram** (2026-11-15): no silhouettes, structure-laid tiles or listed parts. What a chip cannot show legibly, its hover card says
- **a use that only repeats its definition's name is not named again** inside the definition's chip: its place's box says where it is
- **a use whose definition only repeats its name says the definition's kind** (2026-11-08): `ingest module`, never `ingest ingest`. A description stays off the map, which would show it cut short (tried and reverted 2026-11-08); the hover card and the tray say it whole, a use's read through from its definition
- **a definition's part seen through a use is entered through it** (2026-11-08): from the models, a part that opens is entered as seen through the uses that reach it (the view's `via`), so the view stays in the models and the trail reads through them (*models / bin mnd → main / library / sources*); leaving goes back up that way, to the use. A part that opens nothing, or a tile on the map, is picked on its use. It never leaves the models for the definition
- **the meta line has one order everywhere** (the facts strip, folded into the header 2026-11-16): what it counts — a definition's uses, places and subtypes, anything else the blocks, lines and interfaces it holds — then its attributes, the seats it wears, in and out, and its tags as dots in their colours
- **a chip's well shows what it holds** (2026-11-16): every cell holding anything shows its children as a treemap, one level deep, each named where it has room; a leaf shows its header alone. Descriptions and attributes live in the hover card and the tray
- **the treemap fills its space** (2026-11-16): cells sized by weight fill every box, laid landscape-biased (at half width, stretched 2×) so names read across, on landscape and portrait canvases alike. **A chip budget, opened from the top** (2026-11-16, replacing *legible or closed*; chip.md): a view holds as many chips as its room does at a readable size; every box starts closed and the next level opens together, wide before deep, while the view stays within its budget and every chip stays legible — a box opened by hand first, then a model's `open:`, the world root's models, an overview's primary parts. **A flat list is grouped**: a box holding more than the budget draws groups, by kind and then by name range, each entered as the view narrowed to it (chip.md). What was opened by hand resets on each visit
- **a hover card says everything**: held over a chip, a box's title or a tile — a tile of a line or a place's box read as that line or place, else the chip round it — after a second, and from then after a shorter wait until the pointer has been away a while — always after a block's hops light, so the hops are read before a card covers them — its path, its name and kind, what it extends, its description, its facts, its card's face, and where it is used or what it holds. A click reads it in the tray; a double-click enters
- **a chip reads through** (2026-11-08): a usage's chip holds its definition's parts, then its own, as its opened layer draws them; a usage shows its definition's answer (an attribute's default) where it states none. **A usage never shows an unanswered attribute** (2026-11-15): its face and card list only what it or its definition answers; a schema (a definition, a stand-in for one) lists every attribute by its type. A definition's default is typed by its value where its attribute names no type
- **every chip wears its colour** on its edge: a diagram's its kind's, a block's or a definition's its own. **Nothing turns** (2026-11-16, superseding a narrow chip's turned signature): a chip too narrow for its name is avoided by the layout (landscape-biased, the chip budget) and otherwise cut short with …; names are never hidden for an icon where they fit
- **a chip's well is laid as a treemap** (chip.md); an entered view by ELK
- **a model's parts read first in an entered view too**: where some card holds parts of its own (never only behaviours, interfaces, groups or notes), those cards are framed heavier and the rest read quieter until the pointer is on them, as on the map
- **entering** — a double-click on a chip or a box, Enter, the explorer's open, the tray's *read* — flies into its chip, only as far as its own view will stand, then cuts to that view there, fading in, alone, fitted and centred, never above 100% (2026-11-08); the same from a chip on a treemap entered from the map, a model's part; inside, a pick that joins something fits it and its hops, as on the map (2026-11-05). **Every one of them asks core where it goes** and gets one answer: a view and a pick. Inside, a diagram it holds is a card, entered in turn by a double-click. Escape returns to the map and going up by a crumb to a treemap: the drawing gone to starts with the chip left where the view stood, and the camera flies out of it. **A package is a root folder, and folders enter** (2026-11-16): a package or a folder enters as its treemap, framed by its own box; a click only focuses it on its map. **A model is always part of its package**: leaving a model goes up to its package, and leaving a package to the map; Escape goes straight to the map. No view draws other diagrams inline
- **the section decides what entering does**: in the library a package or a folder enters as the library's treemap rooted at it, framed by its own box, and a definition holding parts its drawing (never where it is used: that is the tray's usages, 2026-11-16); in the models a model enters its own drawing, and a package or its folder its treemap (2026-11-16: anything with a well enters). Crossing between them is a jump, asked for from the tray (*view model*, *uses*)
- **letting go** (2026-11-04): Escape, Backspace on a map, or a click on empty ground — a box's open ground, the map's margins, or past it — lets go of everything picked and of the map's focus, back to the section's map, **the camera fitting it whole again** (2026-11-08), **the explorer letting go too** (2026-11-05); two clicks on empty ground go up a level, as two outside a diagram's frame do; with nothing picked, Escape leaves an entered view for the map. **A map's box is taken by its title**. **Showing a list picks nothing**: a table's first row is in hand, never told to the canvas as a pick
- **escape is not a back stack**: a registry leaves for the library map, the definition picked; a view in the models leaves for the models' map, the block picked, however it was reached. Going back to a registry is a library gesture of its own
- **navigation focuses**: on the map a click on a chip or a box, the explorer and the arrow keys (by level while the explorer has the keys, as the chips nest: up and down among one holder's rows, past a section's first or last top row to the next section, left to the holder, right to the first it holds — 2026-11-05; by direction on the canvas) select it and fly the camera to it. The tray's contents pick a block and bring it into view
- **zoom only zooms**: on the map from the whole map fitted; in an entered view as any layer's. It never enters, leaves or changes what is drawn. The camera is held to the map and a band round it, so zoomed back out it settles centred
- **nothing dims**: on a map **only what is picked lights** — a chip, a box, or a block picked as a tile in a chip, read in the tray; in an entered view **what a selection touches** — its lines' far ends, its stand-ins — lights in the relation colour. There is no minimap
- **every card is placed automatically, and there is nothing to choose.** Nothing is laid out by hand, and every layout but a flow-type diagram's adapts to a portrait or a landscape canvas. Each group and folder is laid out on its own, inside out: **layered** where lines join its blocks — a flow and a state machine always — ranked down the page or across it; **a flow-type diagram's direction is fixed** (the user, 2026-12-14: layout-plan.md): set once for the package, overridable per diagram, `down` when unset, never from the canvas's shape; other layered containers rank whichever way fits the canvas's shape; **packed** toward the canvas's shape where none do, its lines drawn over. Placement keeps **reading order**, the blocks' order in the file, wherever the lines leave it free: a layered container ranks inputs first, list order breaking ties (2026-12-21). A flow's plain chain past 12 steps folds into equal columns by its count alone (flow.md *Layout*). **A layer's layout is stable**: it is made once per model and canvas shape; focusing, entering and zooming never lay it out again. Only an edit does, and what stays slides to its new place. **A layer with regions is banded**: its regions are segments in order, one layered run over everything it draws so lines run from band to band — columns where the flow runs across, rows where it runs down, whichever fits the canvas. Regions never nest; only groups do. **Bands follow the list**: each region a band in its list place, a run of blocks in no region a band of its own between them; a region no line meets is packed as one unit, in its place. There is no `order` key: the list is the order. A region draws as its name over a rule, a unit from the next; picked, the whole band shows. **Order is editable**: the tray moves a region earlier or later, and dragging one before or after another along its axis does the same, as dragging reorders a sequence's steps
- **a line is drawn once, at the level where it crosses**: between two cards, or to the edge of the layer. Several between one pair draw as one, counted
- **a name is never cut short**: it wraps. **Every card, room and tile says its full name, kind and content on hover**: on a map, its hover card
- **a note is a card wherever it is drawn**, one size, at most three lines; whole in the tray and on hover
- **each room draws by its kind** — internal, allocation, sequence, class and entity (`er`) — and **the card's kind says which**; a sixth, **registry**, draws a component registry (tags, types), its entries each picked and read in the tray: each kind names its view in `diagram.view` on its definition. A room drawn by its own view sits in its room at the size of what it draws. **In the library a definition holding parts opens its drawing**; one holding none is picked. **In the models a model opens its own drawing**. What describes it — what it extends, its tags, interfaces, settings, structure and usages — is read in the tray. Worked out on every draw, never chosen:

| Room | Draws as | Draws |
|---|---|---|
| a package or a folder | **internal**, `treemap` | its treemap, framed by its own box: what it files, in the section entered from (2026-11-16) |
| a model, in the models | open (2026-11-09) | its parts and behaviours by containment, its primary flows offered from it; re-decided in the mndsite review |
| a definition holding parts, in the library | its kind's view, else **internal** | its own drawing, as a model's (2026-11-16); where it is used is the tray's usages table, never a view |
| a block with something to draw: what it holds, or what its definition holds | **internal**, packed | what it holds, as cards: the rooms among them listing what they hold |
| a grid | **allocation** | its lattice, what sits in its cells, and the relations between them |
| a `flow` or a `state` | **internal**, `layered` | its steps or states, ranked by where their lines point |
| a `sequence` | **sequence** | a grid read as time: each participant a card over its lifeline, the header strips behind them, each step an activation bar on it, each relation a message straight across at its row, the phases as words down the left |
| a `swimlane` | **allocation** | a grid read as lanes, its header row and header column the lane headers: steps in their cells, and the lines between them |
| a `class` | **class** | the definitions its references stand for, one class card each — fields, then behaviours — with what they extend and the relations stored between them, their ends drawn; laid out `layered`, owners first along the canvas's long side (2026-11-15, was *owners above*); a line leaves the row of the field that holds its target, a field only naming one is a link (docs/diagrams/class.md) |
| an `entity` | **er** | the same, one schema card each — columns, keys — the relations' multiplicities as crow's feet, drawn larger than an arrow's head, and nothing extended |
| a stand-in | what it stands for | that block's own view |
| a plain model (`model`; the `treemap` kind retired 2026-11-15; **a model of any other kind draws as that kind**, the user 2026-11-15) | **internal**, `treemap` | **its overview** (2026-11-15, docs/diagrams/tree.md): what it holds as boxes open and chips closed, context's zones round it, About below, its links in words on its chips, lines only when lit; read as the map is (a pick fits it and its hops, a reference hovered says what it stands for), each chip entered. A use of a model draws its model's overview, read through |
| a registry | **registry** | a treemap: its entries as tiles as large as their uses, in the boxes of their home folders |
| an entry of a registry (a tag, a type) | nothing | picked in its registry; the blocks carrying it are the tray's usages table (2026-11-16) |
| an empty block, a leaf, notation or a definition holding no parts | nothing | picked where it is drawn, or on its map |

- **the library is the map's other side**: packages and folders as boxes, each definition a chip of its parts, edged in its own colour, its counts saying its uses; a folder says how many definitions it files. **Tree views draw containment only**, as the explorer lists it (2026-11-16): where a definition is used is the tray's usages table, never a treemap. **Maps are treemaps; an entered view draws its diagram**. **One tree view, two roots**: the map (world) and a model's overview, an entered folder framed as its own root, are one treemap view with open and closed boxes, a chip a closed box (docs/diagrams/tree.md)
- **a use of a definition** is a usage typed by it, a reference standing for it, or a line typed by it, inside a model of any loaded package, at any depth. Parts stored in other definitions are not counted on their own: they appear through those definitions' uses. A subtype is not a use: **a definition says its subtypes beside its uses** — in its chip's counts and its tray overview — so a kind such as `model` reads its models there. A component entry's uses are its registry's
- **a definition holding parts is entered in the library** (2026-11-16, reversing *there is no definition view*): its chip's well previews its parts and entering draws them as its kind's diagram, as a model's are (2026-11-17); a model is drawn in the models. A definition holding none is picked and described in the tray. Where a definition is used is its usages table, never a view
- **only what has something to draw opens**: opening means inspecting a drawing, never an empty room. An empty block's first part is added from its menu (*add a part*) or the explorer; from then on it opens. **A model opens empty**: it is where its first part is drawn. A group, a region, a label and a note never open, nor do their definitions
- **a card that opens wears a thick border**, and a presentation is a stack of slides, never both: one that opens and has a presentation says so with its ▶ alone. Every tool of the suite draws the two so. It lists what it holds as chips, and its icon lights; its menu offers *open*, and no other card's does
- an empty layer says why it is empty, never a blank canvas
- **opening a room enters it**: a package or a folder as its treemap, a grid or a diagram as its drawing. A block holding nothing is picked where it is drawn. Notation, picked on the canvas, is revealed in place and the explorer lights the room it sits in
- a layer's **layout** is a setting, `layout: { kind, cards, view, shape }`, said by its definition, and the one setting a usage may say for itself, inherited like any setting. `kind` is **`layered`** (a flow, a state machine) or **`treemap`** (the `treemap` kind, **drawn as the map is**, 2026-11-02: its blocks as chips, a stand-in what it stands for, in the boxes of what holds diagrams, a group a panel over its members; read only, a chip entered); unsaid, a room is **packed**. An unknown kind draws packed. `cards` is `small` or `large`. `view` names one of the room kinds; a name this build does not know, or a view the block cannot feed, draws as its kind's `base` definition names. **No layout places a card by hand**, and none takes a width in cards
- **the class, entity, sequence and registry views are projections**. They draw what the block already holds and write nothing back: no lifelines, message numbers or extends lines are stored. Their cards are stand-ins, **one object** with the blocks they stand for, so editing them edits those blocks. **The canvas edits in every entered room**, the class, entity and sequence projections included: what a room cannot hold, core refuses and says why. **The maps and the registries are read only**: no menu, key, drag, drop or line drawing edits through them. **A drag never places a card**: dropped in another room it moves the block there, and dropped where it was it stays. The allocation view, the explorer, the tray and the CLI still edit the same blocks
- **a row and its card read alike**: the explorer and the canvas ask core's `role_of` what a block is, and wear the same icon — **a diagram its kind's**, one per kind, a plain block a plain square
- **system marks say what a card stands for**, never how it opens — the icon says that. At most one: **data** (the database mark) where it carries attributes or values; a definition says so with its badge, never a mark. **A stand-in wears no mark of its own** (2026-11-21: the `Ref` and `Pkg` words retired): it wears its target's icon, look and data. **A model wears the tree**: the `model` kind's icon, worn by nothing else
- **one key for the workspace**: what each kind's colour, mark and word mean. **Display is workspace-wide**: the frame, ports and the key are one setting on the tray's workspace tab, the same in every room


## Cards

**A card is one anatomy everywhere** — the suite's `.mnd-card`: an identity edge, a head row of icon, name and kind word (2026-12-12) — **and in mndflow one renderer** (`CardFace`) on the canvas and in the tray; mndmap's player draws the same anatomy from an exported deck. What it shows beyond its identity is its attributes as a table and its content as rendered markdown.

- **one design language, by group**: each group draws alike, stated once on its base definitions

| Group | Name | Corner (top left) | Edge and ground | Icon |
|---|---|---|---|---|
| **parts**: blocks, usages, references | from the left | what it is (`service`), then its handle while unnamed (`service · B6`); never a type word its name repeats; a plain block its handle alone | solid, filled | yes |
| **diagrams** | from the left | its kind, then its handle | as a part, with the thick border of what opens | its kind's |
| **holders**: folder, grid, group, region | a heading | its handle where it shows one, never a type word | folder solid neutral, group dashed, region a band | yes |
| **marks**: start, end, decision | centred; the diamond's inside, a dot's and ring's on hover | none | the shape | none |
| **annotations**: note, label | a label centred on one line; a note's prose from the left | none | a note the document face, a label none | a note's |
| **definitions** | as their usages | what they extend | outlined, no ground; notation's faintly | as their usages |

- **the kind follows the name** on the head's one line, quieter, and wraps to its own line under the name where both do not fit (docs/design card.md); `card.label` and its corner are gone. **The handle stands in while a card is unnamed**; `card.alias` says `show` or `hide` to override. A type word its name repeats is dropped. **A small card's width fits its name** (2026-11-17, docs/design card.md): whole units, up to twice a block, cut with an ellipsis only past that. A corner is never worn where it cannot be drawn: a header, a dot, a ring or a diamond. **A large face sized by hand** cuts its body at the whole lines it holds
- **a card shows what it has**: unsaid, a card draws its large face where that face has something beyond its name to show — a table, a body, records, a picture — and its small face where it is a name alone. A kind's `diagram.cards: small` is the compact view, every card a name; `large` asks for the large face throughout
- **two faces.** The **small** face is the workspace's card size: its corner over its name, its icon and its marks, nothing more. The **large** face fits its content, or takes its definition's `card.size`, held under a preset maximum: its name, then what its **face** maps its content onto — `card.face`, one of a closed set of engine renderers: `table` (its attributes, then its body: an entity's schema, keys marked PK, UK, FK), `class` (its fields, then — under a rule — its behaviours' signatures), `document` (its body), `picture` (what its source points at), `text` (its name alone: no border, ground, icon or marks — a label). A card naming no face is its name alone
- **one table look, wherever a card draws a table** (`.mnd-face-table`): its attributes, and any table its markdown says — ruled inside, no box of its own, a quiet header. **Attributes draw as that table**, from data, never markdown: the name is its top row, with the icon at its right; the marks end the last row; the card's border is the table's; columns are type, name, then key, value and note where any row says one. Column widths are worked out once in views and used both to size the card and to draw it. **A table card is sized by its table**, exactly, never rounded to units. A body shown under the table is markdown
- **the face is the view's, never the zoom's**: a canvas draws what each card has unless its kind's `diagram.cards` says small or large; the tray draws a block large, then small. A face is laid out at its size from the start, so nothing reflows
- **every block's first tab is its overview**, one layout for all: on the left **always a picture of what helps most** — for a block or a room of the model, **what it connects to**: the lines coming in on the left, those going out on the right, each named; for a definition, its registry, or while it is unused its structure drawn read only; for a library folder, its treemap; for a note, its words — **fitted whole to the tray's height and fitted again as the tray resizes** (on every tab past one column, each column scrolls on its own, 2026-11-05), so it is never cropped, with *read* where it is a room; and on the right, under its path, **its description first** (the user, 2026-11-22: what it is for, then its definition, kind, *behaviour* and tags as chips), then **what it holds** (while a presentation plays, the stop takes this column; the player is a bar at the tray's foot), **how it is used** (its lines in and out on the layer it sits on, by port; a definition's uses place by place), **where it sits** and its **text** — each section folding by its name; its counts are the tray head's (design/overview.md). A reference is drawn as what it stands for. **An empty plain block offers the kinds it may become** there, and only there. A host's own tabs still lead
- **the tray asks every element the same questions, in one order**: what it is for, what it is, how it draws, what it carries, what it lists. A card and a line share one tab, named for what is drawn: one face and **every key the element says** on the left, said or carried, one line each and cut short with an ellipsis, the lit key's choices as chips on the right, reading its whole value. **A chip standing for a definition wears that definition's colour**. A definition's settings tab is laid out alike, one key a part of its drawing, the part's settings its choices; **a usage has no settings tab**, since it cannot change them. What a block holds as text heads its contents tab; under it, **a room's blocks in reading order**, grouped under their regions' headings, each picking its card — the blocks the explorer does not list
- traits stay on the tray's card tab, and a long chip list stays whole
- `card.name: hide` leaves the large face its parts alone, and a group or box unnamed; the small face always names
- **each category draws as itself**: a block a card; an interface a seat on its block's wall; a note the `document` face; a label the `text` face, as wide as its words; a notation definition a card in a faint outline; a group a dashed neutral box; a folder a solid neutral box; a region a band under its heading; **a stand-in exactly as what it stands for** — its icon, colour and face, its hover and the tray saying what it stands for and where it lives (2026-11-21) — so only a group reads dashed; **a relation definition a wire swatch** in a faint outline — its name over a short line in its own stroke, a tie's dotted, a head where its lines point
- **a block shown in several rooms is one object**: its home card and every stand-in for it light, pick and edit together, and the overview lists every appearance. A stand-in wears its block's name and look, never a mark or a name of its own; renaming, describing or retyping it changes the block. Moving or deleting a stand-in moves or deletes only that appearance. Dragging a card into another room moves the block itself, never makes a stand-in
- **a definition's card settings describe its usages**: its `card.height` and face size say how its usages size. The definition itself is one plain card in its folder
- **colour is the nearest `family` or `hue` in the chain**: any definition may set its own or change its subtypes'. A subtype saying neither strays from **its parent's shade** by up to half of the `vary` in force, halving at each step, so kin read alike
- **a colormap may colour cards by what they are about** (2026-12-21, docs/colormaps.md): a diagram's `colormap`, else its package's, names rules over tags, kinds or folders; the first colour rule a card matches gives its colour and a named legend row, else its kind's colour; the first status rule its status, an icon in ink beside its kind (2026-12-22). Unset, colour is the kind's, as above
- **role is drawn apart from colour, on the canvas**: a definition — or a stand-in for one — is an **outline**, no ground, its border in its colour, at the card's own corners; a usage is filled. Off the canvas — the tray, the explorer, a host — every card draws filled, in its colour
- **a card's markdown is its source**: frontmatter for its identity and values, then its body. The JSON graph is the truth; the markdown is rendered from it, and read back into ordinary changes

### Card sources

**A card source is a diagram file with a body.** Its frontmatter takes every key and short form a diagram file does: **a usage, never a definition** (2026-11-15: definitions are the package's JSON).

| Frontmatter key | On a usage |
|---|---|
| `name` | its name |
| `type` | the definition it is, by name |
| `tags` | its tags, by name |
| `source` | where its content lives outside |
| `blocks`, `relations` | the layer it holds, as a diagram file states it |
| anything else | a value, answering the attribute of that name |

- **frontmatter and diagram files are one schema**: frontmatter takes every key and short form a diagram file does, and a diagram file is a card source without a body. One reader reads both
- the body after the frontmatter is the block's `body`, kept as written. Tables in it are content, never parsed into values
- **attach** copies a file's markdown onto a block and records `source`; **refresh** is the same gesture asked again. Nothing syncs
- **permissive**: a name in frontmatter that nothing loaded holds, or that more than one package holds, becomes a plain definition where the card lands, and is reported
- **a source folder is a package on disk**, called what its `package.json` says, else what the folder is called: a folder holding `package.json` (the package's graph), a `.json` file per definition, `.yaml` diagram files, and a tree of `.md` files (usages), each folder a folder holder, but one named as a file beside it, which holds that file's parts. **Read one way**: it is collected into one package file, never written back; a definition said twice is refused. Importing one adds it frozen. A definition its usages name and nothing defines is made, its attributes the union of their keys, each type read off the values; a JSON definition wins over anything inferred


### Diagram files

**A diagram file is one block and its single layer, written in the Block and Relation schema with names in place of ids; several diagrams may share a file** (2026-11-15). It mocks up a diagram quickly, reliably and the same way every time: the file is the truth for what it makes. The long form is the schema; short forms spell the same fields.

| Rule | |
|---|---|
| **one block, one layer** | the file names its block and states what any block may: `type` (what it is; for a model, the kind it extends, `model` where none), `settings`, `body`, `tags`, `constraints`, `ports`, `values` (its answers, by name). `blocks` and `relations` are its layer. A block may hold blocks of its own — a group's members, a grid's cells — written under it, or named by `parent`; nothing deeper opens in one file: **a block's parts with layers of their own are files of their own** (*collected, one way*) |
| **several in one file** | YAML documents split by `---`, each a block of its own in file order, each named: small diagrams over the same things (a class and an entity diagram). A file of several owns no directory beside it |
| **name from the file** | `name` may be left out where the file's name says it, after its order prefix (`translate page.yaml`); required in a file of several |
| **no places** | ids, `alias`, `order` and places are never written: ids and handles are minted in file order, `order` is list order, and the layer's layout places the rest. **A part written as its own file is placed where its parent file's list names it** (2026-11-04): an entry saying only its name (`- action` in `core.yaml`, for `core/action.yaml`) is its place, not a second block; a part the list never names follows the list, in path order. A size (`w`, `h`) may be said; a note unsized fits its words |
| **names, not ids** | `traits` name engine traits; `type`, `of`, `tags`, `parent`, `from` and `to` name a block. **One separator, `.`**, as Python's: import, folder, definition, part and port alike (`svc.Gateway`, `Records.Order`, `Pump.in`). A name never holds a `.`; a translator writes one as `-` (`vite-config`). Names are unique among siblings, so a name finds one block. A relation's end may also name a block and a port it wears, its own or its definition's chain's (`Gateway.routes`), or a bare port of the file's block (`requests`): the line joins the block, at that port |
| **convenient, never ambiguous** | any short form is allowed that cannot be read two ways. **A bare name is looked for outward**: the file's own blocks (and the one block of that name another file placed on this file's layer, through its regions and groups), then each enclosing layer up to the model's root, then the package's own definitions and folders, then `base`. A class's or entity's blocks, and the types of ports and attributes, look in definitions only. Nothing else is searched. A name found twice at the level it is found in is refused, naming each match; qualifying it settles it. `check` reports a name that no longer resolves |
| **scope is the package** | a file sees its own package, the packages it imports, and `base`; it never lists packages. Its package's definitions are bare; an import's are qualified by the name it is imported as (`svc.service`); `base` is bare (`base.folder` is `folder`). **Names everywhere** (2026-11-19): a definition file names tags, types and definitions by name as a diagram file does; ids stay internal. A name nothing in scope holds is made where the collection lands, so the file still reads, and **said with its file; `check` fails until it is declared or fixed** |
| **uses, never defines** | a file uses its scope's definitions; definitions are made in the package JSON. Adding to an imported package is publishing a new one |
| **kind defaults** | a kind sets the type of the blocks and relations its file writes bare: a context's and flow's blocks are `block`, a state's `block` joined by `transition`, a dataflow's, class's and entity's blocks references, a sequence's `participants` references joined by `message`, a swimlane's `lanes` references. Said only where it differs |
| **references** | a reference takes its target's name; **`{name: x, of: y}` alone** makes a block a usage of definition `y` or a stand-in for block `y` (2026-11-21); `type: reference` is never written |
| **ports** | a block's `ports`, by flow: `{in: {content: md tree}, out: {dist: site}}`, each port's name to its type (a data or interface definition). The long form, a list of maps of `name`, `type`, `flow`, `side`, `at`, `description` and `note`, says the rest — a note written on a port is tied to it. A seat is `side` with `at`; one without the other is not kept |
| **grids by header** | `cols` and `rows` list a grid's headers; a member's `cell` names its row and column headers, or numbers them; the grid's extent is worked out from its cells |
| **collected, one way** | a file's block lands in the folder its directory makes and records `source`; a top directory holding nothing but definitions files them. **A directory named as a file beside it is that file's block** (`shop.yaml` and `shop/`): the files in it are its parts, so the folders on disk read as the composition. Under it, a directory named as a block the file writes at its top (`customer-facing/` for *Customer facing*) puts its files in that block — a region's or group's members. A markdown card a block names by `source` is read into that block. The file is changed and collected again; nothing made from it is written back |

| Short form | Means |
|---|---|
| a string in `blocks` | a block of that name, typed `block` |
| `type: [names]` in `blocks` | one block per name, of that type |
| any other map in `blocks` | the long form |
| `note: text` on a block | a note beside it, tied to it |
| `note: text` on the file | an untied note, floating beside everything its layer holds |
| an unknown key on a block | a value answering the attribute of that name |
| `A -> B`, `A -> B: name` | a line, named by its value; in a mapping's `records`, a record (`reads -> writes: info`) |
| `start: Placed`, `end: Closed` | a mark of that name |
| `type: [edges]` in `relations` | one line per edge, of that relation type |
| `->` · `<-` · `<->` · `--` | `line.dir` forward, back, both, none; stored only where it differs from the type's |

## Navigation

**The explorer browses the map's tree; the canvas focuses what is selected.** One drawing, one camera: the explorer, a click on the canvas and the arrow keys focus a room the same way; zooming never does.

- the explorer is a **section chain**: each section holds one context and the next lists what it holds. mndmap: source folder → document, the package fixed and hidden
- **mndflow's two sections, library first**, both folded until opened, each with one purpose:

| Section | Purpose | Lists |
|---|---|---|
| **library** | what you build with, and where it is used | every package, `base` first: its definitions in their folders, **never its models**, which list only in the models (2026-11-08), nor a folder holding only models (2026-11-17), **each definition's parts under it**, then its *types* and *tags*, each a group folded until opened |
| **models** | what you are building, and the one place it is drawn | **the models' map, as rows**: every loaded package holding a model, imported ones read only, the folders on the way, then each model and everything the map draws under it; a package holding none does not list. One tree for both (views `model_tree`), handed to the explorer by its host |

- **sections never cascade**: choosing a row in one section never folds or unfolds another, and never changes what it lists. Only the canvas's own layer, and a pick inside it, open the way to them, once each, in the section the canvas shows. A model lists in both; the section it is opened from decides what it opens
- **add makes what its section lists**: in the models, a new empty model, or a part in the picked model or room; in the library, a definition — and, with a definition or a part of one in focus, **a part in it**. Never in a frozen package
- **browse**: choosing a row selects it and the tray shows it. **Inside the package the canvas draws, the canvas follows**: it focuses that room. Browsing anywhere else never moves it
- **focus is lit**: a subtle wash on the row of the block the canvas draws and every row under it, the accent's edge on its own row too, and a strong wash on the selected row and its card
- **trees start folded**: every branch is shut until opened, and the way to the open layer and to a new pick opens once. `base` lists first among the packages
- **every section reads the `parent` tree alike**: what holds branches; notation and interfaces do not list, though notation's definitions do. The models list the map's tree; the library keeps its definitions as rows, being what is dragged in. **A row chosen in the explorer keeps its own fold**: only the way to it opens, so walking never spills what a block holds (2026-11-05)
- **a row says what its card says**: its icon and its system marks are the card's
- **open**: Enter, double-click or →. **Opening focuses a room**, the camera flying to it; a block holding nothing is picked where it is drawn, its room focused. A double-click on a room, Enter on the focus, or *read* in the tray isolates it; Escape brings the rest back. The tray's contents tab lists the focus's blocks in reading order; choosing a row picks its card and brings it into view. **Opening a package or a folder** in either section enters its treemap, framed by its own box; **opening a definition** in the library enters its drawing where it holds parts, else it is picked and the map stays. **A click only picks**, in the explorer as on the canvas: what an entered treemap holds is picked there, never jumped out of; only a double-click navigates. **Opening a model** in the models enters its drawing. The canvas starts on the models' map, the workspace's first model picked, else the first imported one. ← and Backspace leave, staying in the section: up to the room holding the focus
- highlighting and crumbs show the canvas's context, never what is browsed. **Crumbs always follow the canvas, never a pick** (the user, 2026-11-19): a pick on the map, inside an entered view or in the explorer's other section leaves them as they are. **Crumbs read the explorer's path**: the section, then the package, every room on the way, down to what the canvas draws — a region last where it is entered, never other notation. The way up leads them. **They never wrap or squeeze**: across the canvas's width, and where they would run over, the steps after the section fold into one `…`, outermost first, so the layer and what holds it stay readable; the `…` names what it folds and goes to the innermost of them
- selecting on the canvas selects and the sections follow
- **presentations play from a ▶ and a player** (2026-11-12, replacing the walk; player 2026-11-21): a ▶ on a chip's or card's header, or a model's list in the tray's overview, starts one; the controls are a bar at the tray's foot (⏮ ▶/❚❚ ⏭ ■, the stop's place, *into*/*out*, the pace; 2026-11-22), shown only where there is something to play; it plays through its stops as a video does, drawn on the stage itself, moved by mndmap's motion kit (2026-12-12); while it plays the overview's answers column is the stop, its steps kept in view, and the tray follows the step (presentations.md *Played through*, *The player*)
- **one navigation**: core's `read_at`, `open_at`, `leave_at`, `reveal_at` and `held_at` decide where the canvas goes and what the sections hold. Every entering gesture is a `read_at` of what it was on. Both apps, the stage and the tray call them and decide nothing of their own
- a definition dragged from any package onto the canvas lands in the opened model as a use of it; a model dragged in becomes a part, which is how patterns compose
- a usage's row lists its definition's rooms, then its own, folded by default, in the models as in the library. A part is its definition's, so choosing its row never moves the canvas unless the usage is the layer it draws on. Those parts are marked on row and card (dimmed, a link glyph, "from `D`") and carry their route (`usage/block`), so two usages of one definition light apart
- opening a marked row reveals the part on its usage's layer, where it is drawn; opening a usage's own row opens the usage
- **a jump is asked for**: going somewhere else — to a definition, to what a reference stands for, to the other section — happens only from a chip or a button that says so (the tray's definition chip, *view model*, *uses*, *go to*). Picking, browsing, double-clicking and opening a row enter what they are on or reveal it where it is drawn, never somewhere else
- **one highlight**: picking any appearance of a block — its card, a stand-in, a part through a usage, its row, a tile — lights every appearance alike, each by its route, in every section and view. One rule in core, read by the explorer, the canvas and the tray


## Motion

**Motion is how the map shows what moves and where you went.** The camera's flights are built; flows are not yet.

- **flows animate**: data and logic travel along their relations, in their direction
- **navigation animates**: open, leave and reveal fly the camera from one room to the next — zoom eased in scale, the centre in a line — rather than cutting to it
- **a change of drawing cuts where the two meet** (2026-11-08): entering flies into the chip until it stands where the entered view will, then cuts, the view fading in; leaving cuts to the drawing above with the chip where the view stood, then flies out. Within one drawing the zoom never turns back; the old drawing never shows under the new camera
- **one owner of the camera**: the host works out one shot from where it is (what is drawn, picked, presented, entered or left); the canvas lands it, and nothing else moves the camera but the person's own pan and zoom
- **a layout change animates with the camera**: everything drawn is its block's, so a card that stays slides to its new place, a line bends to its new path, and what comes or goes fades, all on the flight's timing. Nothing jumps
- motion is derived from the model, like everything else drawn; nothing is hand-keyed


## Translation

**A system is brought in by a translator, never by bending the model.**

- a **translator** is a project reading or writing a graph through the kit, with a package of its own. It ships definitions, never a module
- **a translator lists; the agent picks; `define` writes** (2026-11-19, every translator): fact tools list components, parts and relations with simple grouping, each pointed at part of the code base (`--unit`) at a level of detail (`--depth`); the calling agent keeps what matters to a perspective or a model; `mnd define` writes what it kept as the library, in the one `code` package's kinds, for any language. Standard tools give traceability (an import graph, a profiled run) where a diagram needs it; the translator stays lean
- **a source folder is what is written**, and `collect` reads it into a workspace, so the door checks what was written (2026-11-02): the models and diagrams composed with the tools, the system's shared vocabulary as definitions. Ids follow the source path and names, so translating again keeps them; a rename is a new block. `source` records where content lives outside; nothing syncs to it
- **tools, then an agent** (2026-11-09; was *heuristics, then agents*): no deterministic translator builds a whole, meaningful model in general. A translator is **a set of agent-first tools** (CLI first, MCP a thin wrapper over the same commands), each targeted at a case the reviews find: **fact tools** read what code says reliably (containment, imports, calls, entries, reads, writes, spawns) and **diagram tools** draw one diagram from a selection. A person or an agent composes models from them, choosing what is primary, naming it and narrating; the tools are plain and simple enough for a person to use directly, and nothing records who made a model (2026-11-11). Composed models are saved as editable files, each block and flow anchored to its source so `check` can flag drift
- **data is never a block in a model** (2026-11-09): it may be a definition, the schema of a port, and it flows between parts and across the system's edge through ports; what lies outside the system is an external block joined by data flows. Model and definitions stay separate
- **round-tripping is the goal**: a system translated in and written back out loses nothing the model can say — a struct or class as a block definition, an enum or alias as a type, a function as a block with interfaces. Writing out never syncs: it writes new files
- a consumer edits the graph as data; only general schema changes land in mndflow, never a consumer's feature

**TypeScript is the second translator, Python the third** (2026-11-01, Python 2026-11-19: apps/py; apps/ts, its stages and settings in its README), through the `code` package's kinds (one general package for every language, 2026-11-19) (package, component, module, and the vocabulary's).

- **facts are found from the graph**, deterministically (imports, calls, cycles, centrality); which of them make a model is the agent's choice (2026-11-09)
- **no hard rules, no fixed grain**: a block is whatever unit the graph says matters, a group of modules or one module; every threshold is a default with a floor and a ceiling, and a setting
- **the library is the system** (2026-11-08): every block a translation reads is a definition in its package, filed by package; a component's modules are its parts. Models hold uses of them and define nothing. **The library is written from what the agent picked** (2026-11-19, was *the translator writes the library only*): models are composed with the tools beside it
- **wide before deep**: the fewest layers that keep each within the budget, a ceiling on depth; the big picture before detail
- **diagrams are visual information, never lists of parts**: no diagram per module; a module is listed in its component, a block of its own where it is its component's only one
- **declared beats inferred** (2026-11-08): the system starts where the project says it runs — a manifest's `bin` and `scripts`, a Dockerfile, a framework's files — and purposes are its own headers; where nothing is declared, at what nothing uses.
- **where code runs is the first split** (2026-11-08): a package running in more than one place (a browser, Node) is split into containers before components are found
- **an entry is named as it is run** (2026-11-08): a package script as it is run (`npm run ingest`), else what enters which unit (`Docker → cli`, `nextra → theme-config`); its description is its entry's header, else none. An entry is a way into a model, not a model of its own (2026-11-09). **A component says what it is for in its members' words**: their headers, most salient first, never a summary of its own. A package without a manifest `description` takes its README's lead paragraph
- **a unit says what it touches**: where it runs, how it is entered, its API (the exports used outside it), the files and config keys it reads, the files it writes, the outside it reaches (actors at the system's edge), its tests
- **a package's definitions read in order**: entries first (`code.entry`), then components by level, then shared modules (`code.shared`); no bands
- **a type read is no dependency**: an import of interfaces and aliases only uses the vocabulary and draws no line; dependency lines name the values read
- **a cycle is one unit**: components importing each other round become one component holding them, a level down; splits that leave fewest modules in cycles win first
- **the vocabulary is shared types only**: interfaces, classes and object types another module reads become definitions, owned where they are declared; module-local types stay out
- **no ports from imports or exports**: a port is a data contract, an import a usage; a port only once there is a contract to name
- **the user reading the translated models is the test**: scores guide, never decide

**mndmap is the first translator**: markdown in, through a **markdown package** (`markdown.json`) that says what a heading, table, list or fence *is*. The parser stays general; the package carries the meaning.

- a scan records names and `source` paths only; no text enters the graph
- the host keeps the session's file handles by `source`. Opening a document reads its current text and parses it into structure
- which documents are read is session state, never a field
- `body` holds what was read, never unread text: a block's content. **`description` is a line saying what a block or a definition is for**, shown on hover and in the tray
- a document is a **usage** in the source folder's domain, typed `md.document` or by its frontmatter; its content blocks are its own children
- a document's frontmatter is its card source; a table in it is a content block, never a grid
- the page draws a document's content with the large face, at the sizes the markdown package's definitions say; the kit's layouts place them
- a source folder draws as the same map: its one package, folders as boxes, documents entered as rooms
- a heading's section is a block holding its heading, content and own sections: a level in the explorer, read whole in its room, which is how a document opens. The markdown package organizes its own definitions by folders


## Architecture

**Rules live in packages; apps bind ports.** The detail is in spec.md.

- **the one law**: dependencies run one way, and only `core` may name a closed set
- **the loop**: a gesture returns an action name, the app runs it, it returns mutations, the app appends them. If an app turns out to be interesting, a seam is in the wrong place
- **one rule, one home**: if changing one behaviour means editing more than one package, or both apps, the rule has no home
- **design first, test second**: driving both apps against the shipped samples is the acceptance test
- **packages are organised with care** (the user, 2026-12-07): `base` holds only the most fundamental cards and definitions, as they are now; every other kind lives in a package for its use case (`code`, `services`, and `data`: what a system keeps outside itself — `database`, `document`, `file`, `queue` — each extending `external`; built 2026-12-12). A system's own store or queue stays its own kind (`services.database`, `services.queue` are components inside it), never an external
- **mndflow holds the vocabulary** (the user, 2026-12-07): kinds, icons, colours and relation styles live in mndflow's packages; mndmap and mndsite read them, never keep their own
- **mndflow lays out, mndmap moves** (the user, 2026-12-07; 2026-12-12): mndflow generates and lays out diagrams and plays its tours on its own stage — treemaps, chips, wires, ports and frame as the editor draws them — moving as the editor moves (2026-12-13: an editor stays stable), with mndmap's kit only for the lighting and draw-in; the focused, chart-deck reading is mndmap's Player, opened over the editor (⤢) from the deck mndflow writes (`deck_of`, also `mnd presentation deck`)
- **One look across the suite** (mndmap's tasking, 2026-12-12): mndflow takes `mndmap/theme.css` — the `--mnd-*` tokens, the app bar, the card anatomy — and keeps only its modelling language (the ramp's families, routes, walls, weights) mixed from them; themes `neo`, `modern`, `light`


## Open

| Question | |
|---|---|
| **walkthroughs** | settled 2026-11-11/12: a **presentation** (was *walk*) is ordered stops, each a state of the overview with one distinct point; its steps are relations or marked blocks, each with one sentence; it lives in the model file (`presentations:`), is made through the CLI, and goes into a sub model's presentation by *into*, never branching (presentations.md). Still open: presentations.md *Open* |
| **what drives a flow** | relation direction, grid reading order, or a behaviour of its own; and whether a flow is a perspective or an overlay |
| **the agent surface** | whether every CLI verb reads and writes JSON, and whether actions are reachable by name from the CLI |
| **the next translator** | TypeScript is built (apps/ts); hardware later |
| **the drag round trip** | dragging a definition from another package into the open structure means leaving the structure in the explorer. Whether a definitions palette stays put beside it |
