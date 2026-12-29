import { describe, expect, it } from "vitest";
import { deck_of, flow_of, front, layer, read_system } from "../src/index.ts";

const card = (name: string, ...lines: string[]) => ({ name: `${name.toLowerCase()}.md`, text: `# ${name}\n\ndescription: What ${name} is.\n${lines.join("\n")}\n` });
const press = (hub: string[], more: string[] = []) => read_system([
  card("Reader", "inputs: pages, join requests", "outputs: news"), card("Press", "inputs: docs (Markdown pages), config, drawings", "outputs: pages"),
  card("Hub", "contains: Artist, Press, Reader", ...hub), card("Artist", "inputs: docs (cards)", "outputs: drawings", ...more), { name: "relations.md", text: "## depends on\n" }]);
const STATED = ["inputs: config, docs", "outputs: pages, news"];
const errors = (s: ReturnType<typeof press>) => s.notes.filter((n) => n.level === "error").map((n) => n.text).join();

describe("what a card contains", () => {
  it("is inside it, in the order it says, each with its own color", () => {
    const s = press(STATED);
    expect(s.cards.find((c) => c.id === "hub")!.kids).toEqual(["artist", "press", "reader"]);
    expect(new Set(s.cards.map((c) => JSON.stringify(c.ink))).size).toBe(4);
    expect(front(s)).toBe("hub");
    expect(layer(s, front(s)).cards).toHaveLength(3);
    expect(errors(s)).toBe("");
  });

  it("is in one card only, is there, and does not hold its holder", () => {
    expect(errors(press(["contains: Pres"]))).toMatch(/contains "Pres".*Did you mean Press\?/);
    expect(errors(press(STATED, ["contains: Press"]))).toMatch(/Press is inside \w+ already/);
    expect(errors(press(STATED, ["contains: Hub"]))).toMatch(/part of what contains it/);
  });
});

describe("a generated deck of cards inside one card", () => {
  it("draws the cards outside it that they name", () => {
    const s = read_system([card("Hub", "contains: Press"), card("Press", "depends on: Bank"), { name: "relations.md", text: "## depends on\n" }]);
    expect(deck_of(s)).toMatch(/layout: links\ncards: \[press, bank\]/);
  });
});

describe("the flow", () => {
  it("runs from what the holder takes, card to card by what each gives, to what the holder gives", () => {
    const s = press(STATED);
    const { cards, ends, lines } = flow_of(s, "hub")!;
    expect(cards.map((c) => c.id)).toEqual(["artist", "press", "reader"]);
    expect(ends.map((e) => e.id)).toEqual(["in.config", "in.docs", "out.pages", "out.news"]);
    expect(lines.map((l) => `${l.from}>${l.to}${l.label && `: ${l.label}`}`).sort()).toEqual(["artist>press: drawings", "in.config>press", "in.docs>artist", "in.docs>press",
      "press>out.pages", "press>reader: pages", "reader>out.news"]);
    // No relation is found in inputs and outputs here, so no line is drawn for them elsewhere
    expect(s.lines).toEqual([]);
  });

  it("ends at all that is loose, where the holder says nothing", () => {
    expect(flow_of(press([]), "hub")!.ends.map((e) => e.id)).toEqual(["in.docs", "in.config", "in.join-requests", "out.news"]);
    expect(flow_of(read_system([card("A"), card("B", "relations: depends on A")]))).toBeNull();
  });

  it("is checked: what the holder says goes in, one inside has to take", () => {
    expect(press(["inputs: docs, colors", "outputs: news"]).notes.map((n) => n.text).join()).toMatch(/"colors" goes in, and no card inside it takes that/);
  });

  it("is a slide, a card at a time in the order the work reaches them", () => {
    const deck = deck_of(press(STATED));
    expect(deck).toContain("layout: flow\ninside: hub");
    expect(deck.match(/text: ".* (takes|gives) .*"/g)).toEqual(['text: "Artist takes docs and gives drawings."', 'text: "Press takes drawings, config and docs and gives pages."', 'text: "Reader takes pages and gives news."']);
  });
});
