import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { ReactFlowProvider } from "@xyflow/react";
import ELK from "elkjs/lib/elk.bundled.js";
import type { ComponentProps } from "react";
import { afterEach, beforeAll, beforeEach, expect, test, vi } from "vitest";
import { flow_of, join, layer, outline, read_cards, system_of_pages, with_pages } from "@mnd/cards";
import { network_of } from "../src/ports";
import { cards_of, with_sections } from "../src/reader/pages";
import { height, path, place } from "../src/reader/place";
import { tiles } from "../src/reader/tiles";
import { Card, Reader } from "../src/reader/Reader";

const system = join(read_cards(`## Shop
description: Sells things.
tags: public
status: active
uses: Bank

### Till
description: Takes the money.
tells: Books

## Books
description: Keeps the count.
`), undefined, { title: "Trade" });

beforeAll(() => {
  vi.stubGlobal("ResizeObserver", class { constructor(private go: (e: unknown[]) => void) {} observe() { this.go([{ contentRect: { width: 900, height: 600 } }]); } unobserve() {} disconnect() {} });
  vi.stubGlobal("matchMedia", () => ({ matches: true }));
});
beforeEach(() => { history.replaceState(null, "", "/"); });
afterEach(() => { cleanup(); vi.restoreAllMocks(); });

test("a system is asked for by its address, and one that holds no cards says so", async () => {
  vi.stubGlobal("fetch", async () => new Response(JSON.stringify(system)));
  const got = await network_of("?system=https://a.example/system.json");
  expect(got!.system!.title).toBe("Trade");
  expect(JSON.parse(got!.opening).graph.blocks["system.till"].parent).toBe("system.shop");
  vi.stubGlobal("fetch", async () => new Response("{}"));
  expect((await network_of("?system=https://a.example/x.json"))!.opening).toContain("holds no system cards");
});

test("a layer is placed with no two cards over each other, and each line ends where it should", async () => {
  const { cards, lines } = layer(system);
  const at = await place(new ELK() as never, cards, lines, 1.6);
  const boxes = [...at.cards.values()];
  expect(boxes).toHaveLength(3);
  for (const a of boxes) for (const b of boxes) if (a !== b) expect(a.x + a.w <= b.x || b.x + b.w <= a.x || a.y + a.h <= b.y || b.y + b.h <= a.y).toBe(true);
  expect(at.lines.map((l) => l.name?.text)).toEqual(["uses", "tells"]);
  expect(path([{ x: 0, y: 0 }, { x: 20, y: 0 }, { x: 20, y: 20 }])).toBe("M0 0L20 0L20 20");
});

test("a card found is told of, and its inside opened; Escape goes back out", async () => {
  render(<Reader system={system} elk={new ELK() as never} />);
  fireEvent.change(screen.getByLabelText("Find a card"), { target: { value: "sells" } });
  fireEvent.click(screen.getByRole("option", { name: /Shop/ }));
  expect(location.hash).toBe("#shop");
  expect(screen.getByRole("complementary", { name: "Shop" }).textContent).toContain("Sells things.");
  fireEvent.click(screen.getByText("Open Shop"));
  expect(location.hash).toBe("#shop/");
  const crumbs = screen.getByRole("navigation", { name: "Where you are" });
  expect([...crumbs.querySelectorAll("button")].map((b) => b.textContent)).toEqual(["", "Trade", "Shop"]);
  fireEvent.click(screen.getByRole("button", { name: "Relations" }));
  expect(document.contains(crumbs)).toBe(true);
  fireEvent.keyDown(window, { key: "Escape" });
  expect(location.hash).toBe("");
});

test("a card shows those inside it and its presentation, and has the room for both", () => {
  const deep = join(read_cards("## Shop\ndescription: Sells.\npresentation: /shop/?present\ncontains: A, B, C, D, E, F, G\n\n" + [..."ABCDEFG"].map((n) => `## ${n}\ndescription: One.\n`).join("\n") + "\n## Bank\ndescription: Pays.\nuses: Shop\n"));
  const [shop, bank] = ["shop", "bank"].map((id) => deep.cards.find((c) => c.id === id)!);
  const kids = shop!.kids.map((id) => deep.cards.find((c) => c.id === id)!);
  const data = { card: shop!, show: deep.show, kids, near: false, look: "", inks: [], onPick: () => {}, onEnter: () => {} };
  const { container } = render(<ReactFlowProvider><Card {...{ data } as unknown as ComponentProps<typeof Card>} /></ReactFlowProvider>);
  expect([...container.querySelectorAll(".rd-within button")].map((b) => b.textContent)).toEqual(["A", "B", "C", "D", "E", "2 more"]);
  expect(container.querySelector(".rd-card.deep:not(.deck) .rd-play")!.getAttribute("href")).toBe("/shop/?present");
  expect(height(shop!) - height(bank!)).toBe(3 * 30 + 20 + 32);
});

test("a card with nothing inside but a presentation is a stack of slides", () => {
  const talk = join(read_cards("## Talk\ndescription: Tells.\npresentation: /talk/\n")).cards.find((c) => c.id === "talk")!;
  const data = { card: talk, kids: [], near: false, look: "", inks: [], onPick: () => {}, onEnter: () => {} };
  const { container } = render(<ReactFlowProvider><Card {...{ data } as unknown as ComponentProps<typeof Card>} /></ReactFlowProvider>);
  expect(container.querySelector(".rd-card.deck:not(.deep) .rd-play")).toBeTruthy();
});

test("a map holds every card in its holder's box, none over another", () => {
  const flat = tiles(system.cards, undefined, 900, 600);
  for (const x of flat) {
    expect(x.x >= 0 && x.y >= 0 && x.x + x.w <= 900 && x.y + x.h <= 600).toBe(true);
    for (const k of x.kids) expect(k.x + k.w <= x.w && k.y + k.h <= x.h).toBe(true);
    for (const y of flat) if (x !== y) expect(x.x + x.w <= y.x || y.x + y.w <= x.x || x.y + x.h <= y.y || y.y + y.h <= x.y).toBe(true);
  }
  expect(flat.find((t) => t.id === "shop")!.kids.map((t) => t.id)).toEqual(["till"]);
  // Too small to open, it says how many it holds instead
  expect(tiles(system.cards, undefined, 200, 120).every((t) => !t.open)).toBe(true);
});

test("the view is kept in the address, and a card is picked on the map", () => {
  render(<Reader system={system} elk={new ELK() as never} />);
  fireEvent.click(screen.getByRole("button", { name: "Map" }));
  expect(location.search).toBe("?view=map");
  fireEvent.click(screen.getByRole("button", { name: "Books" }));
  expect(location.hash).toBe("#books");
  fireEvent.click(screen.getByRole("button", { name: "Relations" }));
  expect([location.search, location.hash]).toEqual(["?view=relations", "#books"]);
});

const hub = join(read_cards("## Hub\ndescription: Holds them.\ninputs: docs, config\noutputs: pages\ncontains: Press, Reader\n\n## Press\ndescription: Makes pages.\ninputs: docs, config\noutputs: pages\n\n## Reader\ndescription: Reads them.\ninputs: pages, config\n"), undefined, { title: "Press" });

test("a flow stands in the frame of the card that holds it, its ends outside", async () => {
  const { cards, ends, lines } = flow_of(hub, "hub")!;
  for (const aspect of [1.8, .5]) {
    const { cards: at, frame } = await place(new ELK() as never, cards, lines, aspect, undefined, ends);
    const within = (id: string) => { const b = at.get(id)!; return b.x >= frame.x && b.y >= frame.y && b.x + b.w <= frame.x + frame.w && b.y + b.h <= frame.y + frame.h; };
    const clear = (id: string) => { const b = at.get(id)!; return b.x + b.w <= frame.x - 20 || b.x >= frame.x + frame.w + 20 || b.y + b.h <= frame.y - 20 || b.y >= frame.y + frame.h + 20; };
    expect(cards.map((c) => within(c.id))).toEqual([true, true]);
    expect(ends.map((e) => clear(e.id))).toEqual([true, true, true]);
    // It runs forward, whichever way the layers go
    const [a, b] = [at.get("press")!, at.get("reader")!];
    expect(a.x + a.w <= b.x || a.y + a.h <= b.y).toBe(true);
  }
});

test("a system one card holds opens inside it, on its flow", () => {
  render(<Reader system={hub} elk={new ELK() as never} />);
  expect(screen.getAllByRole("button", { pressed: true }).map((b) => b.textContent)).toEqual(["Flow"]);
  // Where it opens is named too, with nowhere further up
  expect([...screen.getByRole("navigation", { name: "Where you are" }).querySelectorAll("button")].map((b) => b.textContent)).toEqual(["Hub"]);
  fireEvent.click(screen.getByRole("button", { name: "Relations" }));
  expect(location.search).toBe("?view=relations");
});

const pages = system_of_pages({ title: "Press", pages: [{ url: "/guide/start", name: "Start", size: 900 }, { url: "/guide/more", name: "More", links: ["/guide/start"] }, { url: "/news", name: "News" }] });

const paged = (of: typeof system, id: string) => ({ ...of, cards: of.cards.map((c) => c.id === id ? { ...c, pages: { at: "pages.json", ...outline(pages) } } : c) });

test("a card says how many pages it holds, that it opens, and shows none of them", () => {
  const books = paged(system, "books").cards.find((c) => c.id === "books")!;
  const data = { card: books, show: system.show, kids: [], near: false, look: "", inks: [], onPick: () => {}, onEnter: () => {} };
  const { container } = render(<ReactFlowProvider><Card {...{ data } as unknown as ComponentProps<typeof Card>} /></ReactFlowProvider>);
  expect(container.querySelector(".rd-card.deep:not(.deck)")).toBeTruthy();
  expect(screen.queryByText("Guide")).toBeNull();
  expect(screen.getByText("3 pages")).toBeTruthy();
  const { pages: _, ...bare } = books;
  expect(height(books) - height(bare)).toBe(32);
});

test("a card's pages are read when it is entered, and shown as a map", async () => {
  const asked: string[] = [];
  vi.stubGlobal("fetch", async (at: string) => { asked.push(at); return new Response(JSON.stringify(pages)); });
  history.replaceState(null, "", "/?view=map");
  render(<Reader system={paged(system, "books")} home="https://a.example/system.json" elk={new ELK() as never} />);
  expect(asked).toEqual([]);
  fireEvent.doubleClick(screen.getByRole("button", { name: "Books, 3 inside" }));
  expect(location.hash).toBe("#books/");
  await waitFor(() => expect(screen.getByRole("button", { name: "Guide, 2 inside" })).toBeTruthy());
  expect(asked).toEqual(["https://a.example/pages.json"]);
  fireEvent.click(screen.getByRole("button", { name: "Start" }));
  expect(location.hash).toBe("#books.guide-start");
  expect(screen.getByText("Read its page").closest("a")!.getAttribute("href")).toBe("https://a.example/guide/start/");
});

test("an address inside a card's pages is found once they are read, and pages out of reach say so", async () => {
  vi.stubGlobal("fetch", async () => new Response(JSON.stringify(pages)));
  history.replaceState(null, "", "/?view=map#books.guide/");
  render(<Reader system={paged(system, "books")} home="https://a.example/system.json" elk={new ELK() as never} />);
  await waitFor(() => expect(screen.getByRole("button", { name: "Start" })).toBeTruthy());
  cleanup();
  vi.stubGlobal("fetch", async () => new Response("", { status: 503 }));
  history.replaceState(null, "", "/#books/");
  render(<Reader system={paged(system, "books")} home="https://a.example/system.json" elk={new ELK() as never} />);
  await waitFor(() => expect(screen.getByRole("status").textContent).toContain("could not be read"));
});

test("pages beside a layer's cards leave its flow as it was", () => {
  const whole = with_pages(hub, "hub", pages);
  expect(whole.cards.find((c) => c.id === "hub")!.kids).toEqual(["press", "reader", "hub.guide", "hub.news"]);
  expect(flow_of(cards_of(whole), "hub")).toEqual(flow_of(hub, "hub"));
  expect(layer(cards_of(whole), "hub")).toEqual(layer(hub, "hub"));
});

test("the pages beside a layer's cards are a view of their own, and only when asked for", async () => {
  vi.stubGlobal("fetch", async () => new Response(JSON.stringify(pages)));
  history.replaceState(null, "", "/?view=relations");
  render(<Reader system={paged(hub, "hub")} home="https://a.example/system.json" elk={new ELK() as never} />);
  const button = screen.getByRole("button", { name: "Pages" });
  expect(button.getAttribute("aria-pressed")).toBe("false");
  expect(document.querySelector(".rd-tile")).toBeNull();
  fireEvent.click(button);
  await waitFor(() => expect([...document.querySelectorAll(".rd-map > .rd-tile > button")].map((b) => b.getAttribute("aria-label"))).toEqual(["Guide, 2 inside", "News"]));
  expect(location.search).toBe("?view=pages");
});

test("a card written in several sections holds them", () => {
  const long = join(read_cards("# Shop\ndescription: Sells.\n"));
  const said = { ...long, cards: long.cards.map((c) => ({ ...c, sections: [{ title: "How", body: "By hand." }, { title: "Why", body: "For a living." }] })) };
  expect(with_sections(said).cards.map((c) => [c.name, c.parent, c.is])).toEqual([["Shop", undefined, undefined], ["How", "shop", "page"], ["Why", "shop", "page"]]);
});
