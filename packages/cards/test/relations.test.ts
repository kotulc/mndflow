import { describe, expect, it } from "vitest";
import { drawn, paths, SOLID } from "@mnd/glyphs";
import { COLORS, graph_of, layer, read_relations, read_system, relations_file, STANDARD, scene, system_of_pages } from "../src/index.ts";

const card = (name: string, ...lines: string[]) => ({ name: `${name}.md`, text: `# ${name}\n\ndescription: What ${name} is.\n${lines.join("\n")}\n` });
const set = [card("Shop", "relations: asks Ledger", "opens: Desk", "outputs: orders"), card("Ledger", "inputs: orders"), card("Desk", "purpose: Shows what Ledger holds.")];
const at = (relations: string, cards = set) => read_system([...cards, { name: "relations.md", text: relations }]);
const looked = (look: string) => read_system([...set, { name: "look.yaml", text: look }]);
const told = (s: ReturnType<typeof at>, level = "error") => s.notes.filter((n) => n.level === level).map((n) => n.text);
const errors = (look: string) => told(looked(look));

describe("relations", () => {
  const OWN = "# Relations\n\nWhat matters here.\n\n## asks\ndescription: Waits for an answer.\ncolor: green\n\n## opens\n\n- **also:** shows, starts\n";

  it("are what the file says, each with its meaning and a color of its own", () => {
    const s = at(OWN);
    expect(s.legend.filter((r) => r.line)).toEqual([{ name: "asks", line: "asks", text: "Waits for an answer", ink: { colour: 5 } }, { name: "opens", line: "opens", ink: { colour: 7 } }]);
    expect(s.lines).toEqual([{ from: "shop", to: "ledger", label: "asks", kind: "said", type: "asks", ink: { colour: 5 } }, { from: "shop", to: "desk", label: "opens", kind: "said", type: "opens", ink: { colour: 7 } }]
      );
    expect(s.relations).toHaveLength(2);
    expect(s.cards.map((c) => c.name)).not.toContain("Relations");
  });

  it("may be two between the same cards, on one line", () => {
    const s = at("## asks\n## opens\n", [card("A", "asks: B", "opens: B"), card("B")]);
    expect(s.lines).toMatchObject([{ label: "asks, opens", type: "asks", types: ["asks", "opens"] }]);
    expect(s.legend.map((r) => r.name)).toEqual(["asks", "opens"]);
  });

  it("draw a line worked out only where one says it is found so", () => {
    expect(at(OWN).lines.every((l) => l.kind === "said")).toBe(true);
    const s = at("## hands to\nfound in: inputs and outputs\n\n## names\nfound in: mentions\n", set.map((f) => ({ ...f, text: f.text.replace("relations: asks Ledger", "") })));
    expect(s.lines.map((l) => [l.kind, l.type]).sort()).toEqual([["data", "hands to"], ["mention", "names"], ["said", undefined]]);
  });

  it("are lines of a card by their names, with a slip told and a card that is not there drawn outside", () => {
    expect(told(at("## watches\n", [card("A", "watches: Ledgr"), card("Ledger")]))[0]).toMatch(/Did you mean Ledger/);
    expect(at("## watches\n", [card("A", "watches: Stripe")]).cards.find((c) => c.outside)?.name).toBe("Stripe");
    // With no file, a word that may be a relation is one only where it names a card
    expect(read_system([card("A", "tests: 40 of them")]).cards).toHaveLength(1);
    expect(read_system([card("A", "tests: B"), card("B")]).lines).toMatchObject([{ label: "tests", type: "tests" }]);
  });

  it("say which words are none of them, and what in the file does not read", () => {
    expect(told(at("## opens\n## ask\n"), "advice").join()).toMatch(/"asks" of Ledger, which is not one of your relations. Did you mean "ask"\?/);
    expect(told(at("## asks\ncolor: bluish\nicon: web\nfound in: dreams\n")).join()).toMatch(/bluish.*has no "icon".*not "dreams"/);
    expect(told(at("Nothing yet.\n"))[0]).toMatch(/names no relation/);
    expect(errors("relations: { asks: blue }")[0]).toMatch(/relations\.md/);
  });

  it("are the standard ones without a file, and can be written down as one", () => {
    const s = read_system(set);
    expect(s.lines.find((l) => l.to === "ledger" && l.from === "shop")).toMatchObject({ label: "asks, orders", type: "depends on" });
    expect(s.relations).toBeUndefined();
    const again = read_relations(relations_file(STANDARD, (i) => "colour" in i ? COLORS[i.colour - 1]! : `hue ${i.hue}`));
    expect(again.problems).toEqual([]);
    expect(again.relations.slice(0, 8)).toEqual(STANDARD.slice(0, 8));
  });
});

describe("a card's look and face", () => {
  it("maps one card by its name, under the card's own word", () => {
    const s = read_system([card("A", "color: red"), card("B", "relations: uses A"), { name: "look.yaml", text: "cards: { A: blue, B: pink mnd }\nshow: [type, tags]" }]);
    expect(s.cards.map((c) => c.ink)).toEqual([{ colour: 2 }, { colour: 6 }]);
    expect(s.cards[1]!.icon).toBe("mnd");
    expect(s.show).toEqual(["type", "tags"]);
  });

  it("says what does not read", () => {
    expect(errors("cards: { Ledgr: blue }")[0]).toMatch(/Did you mean Ledger/);
    expect(errors("show: [purpose]")[0]).toMatch(/type, status, description, tags, parts/);
  });

  it("draws the mark filled, by its name or its path, and any other icon as a line", () => {
    expect(drawn("mnd")).toBe(drawn(paths("mnd")));
    // The mark is ink alone
    expect(SOLID.mnd!.match(/M/g)).toHaveLength(46);
    expect(drawn("mnd")).not.toMatch(/accent/);
    expect(drawn('"/><script>')).toBe('<path d=""/>');
    expect(drawn("tag")).toBe(`<path d="${paths("tag")}"/>`);
  });
});

describe("a site's pages as a system", () => {
  const s = system_of_pages({ title: "Docs", pages: [{ url: "/", name: "Home", links: ["/guide/start/", "/gone"] }, { url: "/guide/start", name: "Start", size: 90, links: ["/ref/api#x"] },
    { url: "/guide/next", name: "Next", links: ["/ref/api"] }, { url: "/ref/api", name: "API" }] });

  it("holds each page in its folder, with an address", () => {
    expect(s.cards.map((c) => [c.name, c.parent, c.page])).toEqual([["Home", undefined, "./"], ["Guide", undefined, undefined], ["Start", "guide", "guide/start/"], ["Next", "guide", "guide/next/"], ["Ref", undefined, undefined], ["API", "ref", "ref/api/"]]);
  });

  it("calls a folder by its own name, not its first page's", () => {
    const s = system_of_pages({ title: "Docs", pages: [{ url: "/system", name: "Overview", folder: "The system" }, { url: "/system/a", name: "A" }, { url: "/blog", name: "All posts" }, { url: "/blog/b", name: "B" }, { url: "/api", name: "API" }, { url: "/api/c", name: "C" }] });
    expect(s.cards.filter((c) => c.kids.length).map((c) => c.name)).toEqual(["The system", "Blog", "API"]);
  });

  it("counts the links between two folders as one line", () => {
    expect(layer(s).lines).toEqual([{ from: "home", to: "guide", label: "", kind: "link" }, { from: "guide", to: "ref", label: "2 links", kind: "link" }]);
  });
});

describe("a graph from anywhere", () => {
  it("needs only names and ends", () => {
    const s = graph_of({ cards: [{ name: "One", color: "red" }, { id: "two", parent: "one" }, { id: "three", parent: "gone" }], lines: [{ from: "one", to: "three" }, { from: "one", to: "nowhere" }] })!;
    expect(s.cards.map((c) => [c.id, c.name, c.parent, c.kids])).toEqual([["one", "One", undefined, ["two"]], ["two", "two", "one", []], ["three", "three", undefined, []]]);
    expect(s.lines).toEqual([{ from: "one", to: "three", label: "", kind: "said" }]);
    expect(graph_of({ nodes: [] })).toBeNull();
  });

  it("opens a ring of parents", () => {
    const s = graph_of({ cards: [{ id: "a", parent: "b" }, { id: "b", parent: "c" }, { id: "c", parent: "b" }] })!;
    expect(s.cards.filter((c) => !c.parent)).toHaveLength(1);
  });
});

describe("a diagram as a slide", () => {
  const s = read_system([{ name: "shop.md", text: "# Shop\n\ndescription: Sells.\ncontains: Till, Books\ninputs: money\noutputs: report\n" }, { name: "till.md", text: "# Till\n\ndescription: Takes.\ninputs: money\noutputs: sales\n" }, { name: "books.md", text: "# Books\n\ndescription: Counts.\ninputs: sales\noutputs: report\n" }]);
  it("names its cards, and is none for what is not there", () => {
    const page = ([{ view: "around", of: "till" }, { view: "flow", of: "shop", title: "A sale" }, { view: "around", of: "nobody" }, { view: "map", of: "shop" }] as const).map((of) => scene(s, of)).join("\n\n");
    expect([...page.matchAll(/^## (.*)/gm)].map((m) => m[1])).toEqual(["Around Till", "A sale", "What Shop holds"]);
    expect(page).toContain("layout: around\nof: till");
    expect(page).toContain("layout: map\ninside: shop");
  });
});
