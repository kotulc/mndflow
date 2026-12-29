import { describe, expect, it } from "vitest";
import { fold, read } from "@mnd/core";
import { FLOOR } from "@mnd/defs";
import { deck_of, join, noted, read_system, layer, model_of, read_cards, read_look } from "../src/index.ts";

/** Cards as their author first wrote them: headings over plain lines, in a page about something else. */
const PAGE = `# mndfeed
A page about the project.

## System Cards
Here are some examples: they are only that.

### MndFeed
description: The search index behind MndSpace,member feeds, and links.

purpose: The "brains" behind mndspace.

inputs: system config, search requests

outputs: search results (ranked, best first)

### MndFlow
description: The graph explorer.

maintains: glyphs, icons

### MndSpace
description: The hub.
purpose: One destination
`;
const system = (text: string, look?: string) => join(read_cards(text, "cards.md"), look === undefined ? undefined : read_look(look));
const said = (text: string, look?: string) => system(text, look).notes.map((n) => n.text);

describe("reading", () => {
  it("finds the cards in any page, and passes the rest over", () => {
    const cards = read_cards(PAGE, "README.md", { whole: false });
    expect(cards.map((c) => c.name)).toEqual(["MndFeed", "MndFlow", "MndSpace"]);
    expect(cards[0]).toMatchObject({ inputs: ["system config", "search requests"], outputs: ["search results (ranked, best first)"], line: 7 });
    expect(cards[2]!.purpose).toBe("One destination");
  });

  it("reads frontmatter, headings and plain prose as the same card", () => {
    const want = { name: "Search", description: "Finds things.", inputs: ["words", "filters"], tags: ["core"] };
    for (const text of [
      "---\nname: Search\ndescription: Finds things.\ninputs: [words, filters]\ntags: core\n---\n",
      "# Search\n\nFinds things.\n\n## Inputs\n\n- words\n- filters\n\n## Tags\n\ncore\n",
      "# Search\n- **Description:** Finds things.\n- **Inputs:** words, filters\n- **Tags:** core\n",
      "# Search\nsummary: Finds things.\ninput:\n  - words\n  - filters\ntag: core\n",
    ]) expect(read_cards(text)).toMatchObject([want]);
  });

  it("takes a name from the file, and nests a card under a deeper heading", () => {
    expect(read_cards("It sends mail. Often.", "mail-sender.md")[0]).toMatchObject({ id: "mail-sender", name: "Mail sender", description: "It sends mail." });
    const cards = read_cards("# Shop\ndescription: Sells.\n\n## Till\ndescription: Takes money.\n\n## Notes\nPlain words.\n");
    expect(cards.map((c) => [c.name, c.part_of])).toEqual([["Shop", undefined], ["Till", "Shop"]]);
    expect(cards[0]!.sections).toEqual([{ title: "Notes", body: "Plain words." }]);
  });

  it("keeps what it does not know, and reads no card from code", () => {
    expect(read_cards("# A\ndescription: One.\nowner: The web team\n")[0]!.facts).toEqual([{ name: "owner", value: "The web team" }]);
    expect(read_cards("# A page\n\n```md\n## B\ndescription: Not a card.\n```\n", "README.md", { whole: false })).toEqual([]);
  });
});

describe("joining", () => {
  const cards = `## Web site
description: Shows pages.
outputs: orders
uses: Stripe, Search

## Search
description: Finds pages.
relations: reads Web site

## Billing
description: Takes orders in.
inputs: orders, refunds from Search
`;

  it("draws a line for a relation, for what one gives and another takes, and for a name in passing", () => {
    expect(system(cards).lines).toEqual([
      { from: "web-site", to: "stripe", label: "uses", kind: "said", type: "depends on", ink: { colour: 7 } },
      { from: "web-site", to: "search", label: "uses", kind: "said", type: "depends on", ink: { colour: 7 } },
      { from: "search", to: "web-site", label: "reads", kind: "said", type: "depends on", ink: { colour: 7 } },
      { from: "search", to: "billing", label: "refunds", kind: "data", type: "sends data to", ink: { colour: 4 } },
      { from: "web-site", to: "billing", label: "orders", kind: "data", type: "sends data to", ink: { colour: 4 } },
    ]);
    expect(system(cards).cards.find((c) => c.id === "stripe")).toMatchObject({ outside: true, name: "Stripe" });
    expect(join(read_cards(PAGE, "README.md", { whole: false })).lines).toEqual([{ from: "mndfeed", to: "mndspace", label: "", kind: "mention", type: "mentions" }]);
  });

  it("raises a line to the layer it is drawn on", () => {
    const s = system("## A\ndescription: a\n\n### A one\ndescription: x\ntells: B one\n\n## B\ndescription: b\n\n### B one\ndescription: y\n");
    expect(s.lines).toHaveLength(1);
    expect(layer(s).lines).toMatchObject([{ from: "a", to: "b", label: "tells" }]);
    expect(layer(s, "a")).toMatchObject({ cards: [{ id: "a-one" }], lines: [] });
    expect(layer(s, "a", { near: true }).cards.map((c) => c.id)).toEqual(["a-one", "b"]);
  });

  it("says what is missing, where, and what to write", () => {
    expect(said("## A\npurpose: To be.\n\n## B\ndescription: b\nuses: Serch\n\n## Search\ndescription: s\n")).toEqual(expect.arrayContaining([
      expect.stringContaining('Add a line: "description: ..."'), expect.stringContaining("Did you mean Search?")]));
    expect(said("## A\ndescription: a\npart of: B\n\n## B\ndescription: b\npart of: A\n").join()).toContain("which is part of it");
    expect(said("## A\ndescription: a\n\n## A\ndescription: again\n").join()).toContain("already a card called A");
    expect(said("## A\ndescription: a\ncolor: bleu\nicon: serch\n").join()).toMatch(/no color "bleu".*did you mean search\?/);
  });
});

describe("the look", () => {
  const cards = "## A\ndescription: a\ntype: engine\ntags: public\n\n## B\ndescription: b\ntype: store\n\n## C\ndescription: c\ntype: store\ncolor: pink\nstatus: live\n";
  const inks = (look?: string) => system(cards, look).cards.map((c) => c.ink);

  it("colours by type, a card's own word first, and explains it", () => {
    expect(inks("types: { engine: blue gear }")).toEqual([{ colour: 7 }, { colour: 1 }, { colour: 6 }]);
    expect(system(cards, "types: { engine: { color: blue, name: Engines } }").legend).toEqual([
      { name: "Engines", ink: { colour: 7 } }, { name: "store", ink: { colour: 1 } }, { name: "done", status: "done" }]);
  });
  it("colours by card where types tell nothing apart, or when asked", () => {
    expect(join(read_cards(PAGE, "R.md", { whole: false })).cards.map((c) => c.ink)).toEqual([{ colour: 1 }, { colour: 2 }, { colour: 3 }]);
    expect(inks("color by: tag\ntags: { public: hue 200 }")).toEqual([{ hue: 200 }, undefined, { colour: 6 }]);
  });
  it("names what it cannot read", () => {
    expect(read_look("color by: mood\ntypes: { a: blu }\nfonts: big").problems).toHaveLength(3);
  });
});

describe("what is written from it", () => {
  const s = system(`${PAGE}\n### Parts\ndescription: p\ntype: engine\ntags: core\nstatus: planned\n\n#### Inner\ndescription: i\ntype: person\nuses: MndFlow\n`);
  it("is a model MndFlow opens with no faults", () => {
    const opened = read(JSON.stringify(model_of(s)), FLOOR);
    expect(opened.faults).toEqual([]);
    const { blocks } = fold(opened.log);
    expect(blocks["system.inner"]).toMatchObject({ parent: "system.parts", type: "actor" });
    expect(blocks["system.parts"]).toMatchObject({ type: "type.engine", settings: { card: { status: "planned" } } });
  });
  it("is a deck naming cards that exist", () => {
    const deck = deck_of(s);
    for (const [, named] of deck.matchAll(/^cards: \[(.*)\]$/gm)) for (const id of named!.split(", ")) expect(s.cards.map((c) => c.id)).toContain(id);
    expect(deck).toContain("## Inside Parts");
  });
});

describe("a line", () => {
  it("says what passes between two, rather than that one uses the other", () => {
    const got = system("# Visitor\ntype: person\ndescription: Reads.\nuses: Site\noutputs: words\n\n# Site\ndescription: Is read.\npurpose: P\ninputs: words\n");
    expect(got.lines).toEqual([{ from: "visitor", to: "site", label: "words", kind: "data", type: "sends data to", ink: { colour: 4 } }]);
    expect(got.notes).toEqual([]);
  });
});

describe("a folder", () => {
  const files = [
    { name: "look.yaml", text: "types: { shop: blue store }" }, { name: "deck.md", text: "# My talk\n## A slide" },
    { name: "README.md", text: "# How to write cards\nWrite one file each." }, { name: "parts/store.md", text: "type: shop\ndescription: Sells things." },
  ];
  it("is its cards and its look; its deck and the pages about it are passed over", () => {
    const got = read_system(files, { title: "Shop" });
    expect(got.cards.map((c) => [c.name, c.ink])).toEqual([["Store", { colour: 7 }]]);
    expect(got.title).toBe("Shop");
  });
  it("names the file that does not read, and reads the rest", () => {
    const got = read_system([...files, { name: "bad.md", text: "---\ntags: [a\n---\n" }]);
    expect(got.cards).toHaveLength(1);
    expect(noted(got.notes[0]!)).toMatch(/^bad\.md {2}the lines between the dashes do not read/);
  });
});
