import { readFileSync } from "node:fs";
import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import ELK from "elkjs/lib/elk.bundled.js";
import { afterEach, beforeAll, beforeEach, expect, test, vi } from "vitest";
import { around, front, graph_of } from "@mnd/cards";
import { App } from "../src/App";
import { cards_of } from "../src/reader/pages";
import { drawing } from "../src/reader/pictures";
import { opening, sites_in, views_of } from "../src/reader/places";
import { Reader } from "../src/reader/Reader";
import { system_at, system_of_files } from "../src/reader/systems";
import { round, things_in, things_of } from "../src/reader/things";

const space = graph_of(JSON.parse(readFileSync("apps/web/public/mndspace.json", "utf8")))!;
const core = cards_of(space);

beforeAll(() => {
  vi.stubGlobal("ResizeObserver", class { constructor(private go: (e: unknown[]) => void) {} observe() { this.go([{ contentRect: { width: 900, height: 600 } }]); } unobserve() {} disconnect() {} });
  vi.stubGlobal("matchMedia", () => ({ matches: false }));
});
beforeEach(() => { localStorage.clear(); history.replaceState(null, "", "/"); });
afterEach(() => { cleanup(); vi.unstubAllGlobals(); vi.stubGlobal("matchMedia", () => ({ matches: false }));
  vi.stubGlobal("ResizeObserver", class { constructor(private go: (e: unknown[]) => void) {} observe() { this.go([{ contentRect: { width: 900, height: 600 } }]); } unobserve() {} disconnect() {} }); });

test("the example is the suite, with parts in each project and nothing of the machine it was made on", () => {
  expect(front(core)).toBe("mndspace");
  for (const id of ["mndsite", "mndmap", "mndflow", "mndfeed"]) expect(core.cards.find((c) => c.id === id)!.kids.length).toBeGreaterThan(1);
  expect(JSON.stringify(space)).not.toMatch(/":"https?:\/\/localhost|\/Users\//);
});

test("around a card is all it works with, from any layer, and never what holds it", () => {
  const { cards, lines } = around(core, "mndsite");
  expect(cards.map((c) => c.id)).toEqual(expect.arrayContaining(["mndsite", "mndmap", "mndflow", "mndfeed"]));
  expect(cards.some((c) => c.id === "mndspace")).toBe(false);
  for (const l of lines) expect([l.from, l.to]).toContain("mndsite");
});

test("the library lists every site, the app's own first, with its drawings, components, inputs and outputs", () => {
  expect(sites_in(space)[0]!.id).toBe("mndspace");
  const [own, ...linked] = sites_in(space, "mndflow");
  expect(own!.id).toBe("mndflow");
  expect(linked.map((s) => s.id)).toEqual(expect.arrayContaining(["mndspace", "mndmap", "mndsite", "mndfeed"]));
  expect(own!.drawings.map((d) => d.view)).toEqual(views_of(space, core, "mndflow"));
  expect(own!.parts.map((c) => c.id)).toEqual(expect.arrayContaining(core.cards.find((c) => c.id === "mndflow")!.kids));
  expect(own!.things.some((t) => /^(From|Into) /.test(t.says))).toBe(true);
  const ids = [own!, ...linked].flatMap((s) => s.drawings.map((d) => d.id));
  expect(new Set(ids).size).toBe(ids.length);
});

test("every drawing in the library has a picture, where its site's pages are in the system too", () => {
  for (const site of sites_in(space)) for (const d of site.drawings) expect([d.id, drawing(space, core, d, "art").slice(0, 4)]).toEqual([d.id, "<svg"]);
});

test("what passes between two systems is a place of its own, between who gives it and who takes it", () => {
  const sites = things_in(core).get("~published-sites")!;
  expect(sites.gives.length).toBeGreaterThan(0);
  expect(sites.takes.length).toBeGreaterThan(0);
  const { cards, lines } = round(sites, core);
  expect(cards.map((c) => c.id)).toEqual(expect.arrayContaining([...sites.gives, "~published-sites", ...sites.takes]));
  for (const l of lines) expect([l.from, l.to]).toContain("~published-sites");
  expect(views_of(space, core, "~published-sites")).toEqual(["connections"]);
  expect(things_of(core, things_in(core), "mndfeed").map((t) => t.card.id)).toContain("~published-sites");
  // Said of a part, what holds the part is not named beside it
  for (const t of things_in(core).values()) expect(t.gives).not.toContain("mndspace");
});

test("a place's inputs and outputs are apart, as its card says them, and what its parts pass on is neither", () => {
  const all = things_of(core, things_in(core), "mndmap");
  const of = (side: string) => all.filter((t) => t.side === side).map((t) => t.card.id);
  expect(of("in")).toEqual(["~docs"]);
  expect(of("out")).toContain("~presentations");
  expect(of("within")).toEqual(expect.arrayContaining(["~slides", "~drawings"]));
});

const open_app = (own?: string) => render(<App network={{ system: space }} {...(own && { own })} elk={new ELK() as never} />);
const way = () => [...screen.getByRole("navigation", { name: "Where you are" }).querySelectorAll("li")].map((b) => b.textContent);

test("the app opens on its library, and the way back to it is the same from everywhere", async () => {
  open_app("mndflow");
  expect(way()).toEqual(["Library"]);
  const sites = screen.getByRole("navigation", { name: "Sites" });
  expect(sites.textContent).toMatch(/^This siteMndFlowLinked sites/);
  fireEvent.click(within(sites).getByRole("button", { name: /MndMap/ }));
  expect(location.search).toBe("?at=mndmap");
  expect(way()).toEqual(["Library", "MndMap"]);
  fireEvent.click(screen.getByRole("button", { name: /How MndMap works/ }));
  expect([location.search, location.hash]).toEqual(["", "#mndmap/"]);
  expect(way()).toEqual(["Library", "MndSpace", "MndMap"]);
  fireEvent.click(within(screen.getByRole("navigation", { name: "Where you are" })).getByRole("button", { name: "Library" }));
  expect(way()).toEqual(["Library"]);
  expect(location.hash).toBe("");
});

test("each of a site's drawings opens as it is shown", () => {
  open_app("mndflow");
  for (const d of sites_in(space, "mndflow")[0]!.drawings) {
    fireEvent.click(screen.getByRole("button", { name: new RegExp(d.title) }));
    expect(screen.getAllByRole("button", { pressed: true }).map((b) => b.textContent)).toContain({ flow: "Flow", relations: "Relations", connections: "Connections", pages: "Composition", links: "Links" }[d.view]);
    fireEvent.click(within(screen.getByRole("navigation", { name: "Where you are" })).getByRole("button", { name: "Library" }));
  }
});

test("the contents list every system, always the same, and what the open one is made of, to pick or go to", async () => {
  render(<Reader system={space} elk={new ELK() as never} />);
  const outline = screen.getByRole("navigation", { name: "Contents" });
  const here = () => outline.querySelector("[aria-current]")!.textContent;
  const listed = (name: string) => within(within(outline).getByRole("region", { name })).getAllByRole("button").map((b) => b.textContent);
  const systems = listed("Systems");
  expect(opening(core)).toBe("mndspace");
  expect(here()).toBe("MndSpace");
  fireEvent.click(within(within(outline).getByRole("region", { name: "Systems" })).getByRole("button", { name: "MndFeed" }));
  expect([location.hash, here()]).toEqual(["#mndfeed/", "MndFeed"]);
  expect(listed("Systems")).toEqual(systems);
  const parts = listed("Components");
  // A click picks it where it is, and nothing in the list moves
  fireEvent.click(within(outline).getByRole("button", { name: "published sites" }));
  expect([location.hash, location.search]).toEqual(["#~published-sites", "?in=mndfeed"]);
  expect(listed("Components")).toEqual(parts);
  fireEvent.doubleClick(within(outline).getByRole("button", { name: "published sites" }));
  expect(location.hash).toBe("#~published-sites/");
  expect(way()).toEqual(["MndSpace", "published sites"]);
  // The list one came from stays, to go on through
  expect(within(outline).getByRole("button", { name: "search results" })).toBeTruthy();
  fireEvent.click(within(outline).getByRole("button", { name: "MndSpace" }));
  await waitFor(() => expect(here()).toBe("MndSpace"));
});

test("a part picked on a map is let go by a click on it, on what holds it, or beside it", () => {
  // jsdom gives the drawing no size of its own
  vi.spyOn(HTMLElement.prototype, "clientWidth", "get").mockReturnValue(1200);
  vi.spyOn(HTMLElement.prototype, "clientHeight", "get").mockReturnValue(800);
  history.replaceState(null, "", "/?view=pages#mndmap/");
  const { container } = render(<Reader system={space} elk={new ELK() as never} />);
  const picked = () => container.querySelectorAll(".rd-tile.picked").length;
  const tile = () => container.querySelector<HTMLElement>(".rd-tile:not(.open) > button")!;
  expect(tile()).toBeTruthy();
  const outside = [tile, () => container.querySelector<HTMLElement>(".rd-map")!];
  for (const beside of outside) {
    fireEvent.click(tile());
    expect(picked()).toBe(1);
    fireEvent.click(beside());
    expect(picked()).toBe(0);
  }
  vi.restoreAllMocks();
});

test("a person's own files are read as cards or as a graph, and say so when they are neither", async () => {
  const cards = await system_of_files([new File(["# Shop\n\ndescription: Sells.\nuses: Bank\n"], "shop.md"), new File(["# Bank\n\ndescription: Pays.\n"], "bank.md")]);
  expect(typeof cards === "string" ? cards : cards.system.cards.map((c) => c.id).sort()).toEqual(["bank", "shop"]);
  expect(typeof await system_of_files([new File([JSON.stringify(space)], "s.json")])).toBe("object");
  expect(await system_of_files([new File(["{oops"], "s.json")])).toBe("s.json holds no cards");
  expect(await system_of_files([new File(["x"], "s.png")])).toMatch(/Choose Markdown cards/);
});

test("an address is asked as a network, then as a site, and says when it has nothing", async () => {
  const asked: string[] = [];
  vi.stubGlobal("fetch", async (at: string) => { asked.push(at); return at.endsWith("/system.json") ? new Response(JSON.stringify(space)) : new Response("", { status: 404 }); });
  const got = await system_at("a.example/docs/");
  expect(asked).toEqual(["https://a.example/docs/api/system", "https://a.example/docs/system.json"]);
  expect(typeof got === "string" ? got : got.home).toBe("https://a.example/docs/system.json");
  vi.stubGlobal("fetch", async () => new Response("", { status: 404 }));
  expect(await system_at("a.example")).toMatch(/No system was found at a\.example/);
  expect(await system_at("javascript:alert(1)")).toBe("That is not an address");
});
