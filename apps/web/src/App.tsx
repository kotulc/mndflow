/** **The app**: a library of the drawings there are, site by site, and the reader for the one opened. The address says where one
 *  is: nothing the library, `?at=mndmap` another site's shelf, `#mndmap/` a place in the network, and `?system=<url>` a place
 *  in a system of one's own. */
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Library, step, tell_place, type Item, type Shelf } from "mndmap/library";
import { drawn, key, slug, type Entry } from "@mnd/cards";
import { useHostFind, useHostTheme } from "./host";
import { ink_of_card } from "./reader/marks";
import { Open } from "./reader/Open";
import { cards_of } from "./reader/pages";
import { sites_in, type Site } from "./reader/places";
import type { ELK } from "./reader/place";
import { found, Reader } from "./reader/Reader";
import { SIDES } from "./reader/things";
import { system_at, system_of_files, type Shown } from "./reader/systems";

const UNIT = ["diagram", "diagrams"] as const;

/** Where the address says one is. */
const place_of = () => { const at = new URLSearchParams(location.search); return { system: at.get("system"), at: at.get("at"), inside: location.hash.length > 1 }; };

/** `network`: every site there is, drawn from their cards. `own`: the name of the site holding the app. `first`: the system
 *  the address asks for, read, or why it could not be. */
export function App({ network, own, first, elk }: { network: Shown; own?: string; first?: Shown | string | undefined; elk: ELK }) {
  useHostTheme();
  const [spot, set_spot] = useState(place_of);
  // One of the person's own, by its address, or by its files, which have none
  const [other, set_other] = useState<Shown | undefined>(typeof first === "object" ? first : undefined);
  const [opening, set_opening] = useState(typeof first === "string");
  const [wrong, set_wrong] = useState(typeof first === "string" ? first : "");
  const count = useRef(0);

  const see = useCallback(() => { const now = place_of(); set_spot(now); if (!now.system) set_other(undefined); tell_place(); }, []);
  useEffect(() => { tell_place(); addEventListener("popstate", see); return () => removeEventListener("popstate", see); }, [see]);
  const go = useCallback((say: { system?: string; at?: string; view?: string }, hash = "") => {
    const to = new URL(location.href);
    for (const name of ["system", "at", "view", "in"] as const) { const value = name === "in" ? undefined : say[name]; if (value) to.searchParams.set(name, value); else to.searchParams.delete(name); }
    to.hash = hash;
    step(to);
    see();
  }, [see]);

  const show = (got: Shown | string) => {
    if (typeof got === "string") { set_wrong(got); set_opening(true); return; }
    count.current++;
    go(got.home ? { system: got.home } : {});
    set_wrong(""); set_opening(false); set_other(got);
  };
  useEffect(() => {
    const over = (e: DragEvent) => { if (e.dataTransfer?.types.includes("Files")) e.preventDefault(); };
    const drop = (e: DragEvent) => { if (!e.dataTransfer?.files.length) return; e.preventDefault(); void system_of_files(Array.from(e.dataTransfer.files)).then(show); };
    addEventListener("dragover", over); addEventListener("drop", drop);
    return () => { removeEventListener("dragover", over); removeEventListener("drop", drop); };
  });

  const sites = useMemo(() => sites_in(network.system, own), [network, own]);
  const leave = () => { set_other(undefined); go({}); };
  const choose = () => { set_wrong(""); set_opening(true); };
  const from = { label: "Library", run: leave };
  const shown = other ?? (spot.inside ? network : undefined);
  useEffect(() => { document.title = other?.system.title ?? "MndFlow"; }, [other]);
  return <>
    {shown ? <Reader key={other ? count.current : "network"} {...shown} {...(own && { own })} from={from} tools={[{ icon: "import_file", title: "Open a system of your own", run: choose }]} elk={elk} />
      : <Shelves network={network} sites={sites} at={spot.at} {...(own && { own })} go={go} onChoose={choose} />}
    {opening && <Open wrong={wrong} onFiles={(f) => void system_of_files(f).then(show)} onAddress={(a) => void system_at(a).then(show)} onClose={() => set_opening(false)} />}
  </>;
}


/** A card as the library shows one: its icon, its color and a line. */
const block = (c: Entry, meta?: string, text?: string): Item => ({ id: c.id, title: c.name, mark: `<svg viewBox="0 0 24 24">${drawn(c.icon)}</svg>`, ...(c.ink && { color: ink_of_card(c.ink) }), ...(meta && { meta }), ...(text && { text }) });

type ShelvesProps = { network: Shown; sites: Site[]; own?: string; at: string | null; go: (say: { at?: string; view?: string }, hash?: string) => void; onChoose: () => void };

function Shelves({ network: { system }, sites, own, at, go, onChoose }: ShelvesProps) {
  const core = useMemo(() => cards_of(system), [system]);
  const here = sites.find((s) => s.id === at) ?? sites[0];
  const is_own = !!own && !!sites[0] && slug(sites[0].title) === own;
  const [arts, set_arts] = useState<ReadonlyMap<string, string>>(new Map());
  // Each picture is of the drawing itself, one after the other so that the page answers meanwhile
  useEffect(() => {
    let live = true;
    void import("./reader/pictures").then(async ({ drawing }) => {
      for (const d of here?.drawings ?? []) {
        await new Promise((r) => setTimeout(r));
        if (!live) return;
        set_arts((all) => all.has(d.id) ? all : new Map(all).set(d.id, drawing(system, core, d, `art-${key(d.id).replace(/\W+/g, "-")}`)));
      }
    });
    return () => { live = false; };
  }, [here, system, core]);

  const name = (id: string) => core.cards.find((c) => c.id === id)!.name;
  useHostFind((typed) => found(core, typed.trim().toLowerCase()).slice(0, 6).map((c) => ({ id: c.id, label: c.name, icon: c.icon, ...(c.parent && { detail: `in ${name(c.parent)}` }) })), () => {}, (id) => go({}, id));
  if (!here) return null;
  return <div className="rd">
    <Library trail={here === sites[0] ? [{ label: "Library" }] : [{ label: "Library", go: () => go({}) }, { label: here.title }]} unit={UNIT} shelves={sites.map(({ id, title, text, url }): Shelf => ({ id, title, ...(text && { text }), ...(url && { url }) }))} {...(is_own && { own: sites[0]!.id })} at={here.id} onShelf={(id) => go(id === sites[0]!.id ? {} : { at: id })}
      title="Diagrams" items={here.drawings.map((d) => ({ id: d.id, title: d.title, text: d.text, meta: d.count, ...(arts.has(d.id) && { art: arts.get(d.id)! }) }))}
      groups={[{ title: "Components", items: here.parts.map((c) => block(c, c.type, c.description)) }, ...SIDES.map(([side, title]) => ({ title, items: here.things.filter((t) => t.side === side).map((t) => block(t.card, t.says)) }))]}
      onOpen={(id) => { const d = here.drawings.find((x) => x.id === id); go(d && here.drawings.find((x) => x.of === d.of) !== d ? { view: d.view } : {}, `${d?.of ?? id}/`); }}>
      <p className="mnd-library-more">Have cards of your own? <button type="button" onClick={onChoose}>Open them</button>. They stay in your browser.</p>
    </Library>
  </div>;
}
