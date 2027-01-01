/** **Everything in the network**, as a map or a list: every page, post and medium of every site, with what links to, shows or
 *  holds it. Kinds, lines, sites, tags and words narrow it. What is picked, and the site, are in the address. */
import { useCallback, useEffect, useMemo, useState } from "react";
import { Handle, Position, ReactFlow, ReactFlowProvider, useReactFlow, useStore, type Edge, type Node, type NodeProps } from "@xyflow/react";
import { useHostFind } from "../host";
import { Bar, type Hit, type Step } from "./Bar";
import { Block } from "./Block";
import { KINDS, says, SIZE, spread, type Contents, type Held, type Kind } from "./contents";
import { Glyph, inked, web } from "./marks";
import "@xyflow/react/dist/style.css";

const MOST_TAGS = 14;
const same = (a: string | null, b: string | null) => a?.toLowerCase() === b?.toLowerCase();
/** Where the address asks for one kind, the others start hidden. */
const others_than = (only?: string | null) => new Set(only && Object.hasOwn(KINDS, only) ? Object.keys(KINDS).filter((k) => k !== only) : []);
/** Below this, names are too small to read. */
const NAMED = .55;

type ItemNode = Node<{ item: Held; look: string }, "item">;
type RingNode = Node<{ title: string; look: string }, "ring">;

function Dot({ data: { item, look } }: NodeProps<ItemNode>) {
  const kind = KINDS[item.kind];
  return <div className={`rd-dot ${look}`} style={inked(kind.ink)} title={`${kind.one}: ${item.title}`}>
    <Handle type="target" position={Position.Top} isConnectable={false} /><Handle type="source" position={Position.Top} isConnectable={false} />
    {item.kind === "image" && web(item.url) ? <img src={item.url} alt="" loading="lazy" /> : <Glyph icon={kind.icon} />}
    <span>{item.title}</span>
  </div>;
}
const Ring = ({ data: { title, look } }: NodeProps<RingNode>) => <div className={`rd-ring ${look}`}><b>{title}</b></div>;
const NODES = { item: Dot, ring: Ring };

export type ContentProps = { contents: Contents; picked: string | null; at: string | null; only?: string | null; from: Step; go: (say: { content: string; at?: string }) => void };

export function Content(props: ContentProps) {
  return <ReactFlowProvider><Everything {...props} /></ReactFlowProvider>;
}

function Everything({ contents, picked: asked, at, only, from, go }: ContentProps) {
  const { sites, items, relations, lines } = contents;
  const [listed, set_listed] = useState(false);
  const [off, set_off] = useState<ReadonlySet<string>>(() => others_than(only));
  const [tag, set_tag] = useState<string | null>(null);
  const [words, set_words] = useState("");
  const flow = useReactFlow();
  const far = useStore((s) => s.transform[2] < NAMED);

  const by = useMemo(() => new Map(items.map((i) => [i.id, i])), [items]);
  const placed = useMemo(() => spread(contents), [contents]);
  const site = sites.findIndex((s) => s.name === at);
  const picked = asked && by.has(asked) ? asked : null;
  const on_site = useMemo(() => site < 0 ? items : items.filter((i) => i.site === site), [items, site]);
  const kinds = (Object.keys(KINDS) as Kind[]).map((kind) => ({ kind, count: on_site.filter((i) => i.kind === kind).length })).filter((k) => k.count);
  const tags = useMemo(() => {
    // One tag however it is cased, by the name met first
    const counts = new Map<string, [string, number]>();
    for (const t of on_site.flatMap((i) => i.tags)) counts.set(t.toLowerCase(), [counts.get(t.toLowerCase())?.[0] ?? t, (counts.get(t.toLowerCase())?.[1] ?? 0) + 1]);
    return [...counts.values()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).slice(0, MOST_TAGS);
  }, [on_site]);

  const typed = words.trim();
  const shown = useMemo(() => on_site.filter((i) => !off.has(i.kind)), [on_site, off]);
  const drawn = useMemo(() => { const ids = new Set(shown.map((i) => i.id)); return lines.filter((l) => !off.has(l.relation) && ids.has(l.from) && ids.has(l.to)); }, [shown, lines, off]);
  const hits = useMemo(() => typed || tag ? shown.filter((i) => (!typed || says(i, typed)) && (!tag || i.tags.some((t) => same(t, tag)))) : shown, [shown, typed, tag]);
  /** What stands out: what was searched for, else the one picked and all it goes with. */
  const lit = useMemo(() => {
    if (typed || tag) return new Set(hits.map((i) => i.id));
    return picked ? new Set([picked, ...drawn.flatMap((l) => l.from === picked ? [l.to] : l.to === picked ? [l.from] : [])]) : null;
  }, [hits, typed, tag, picked, drawn]);

  const pick = useCallback((id: string | null) => { set_tag(null); set_words(""); go({ content: id ?? "", ...(at && { at }) }); }, [go, at]);
  const choose = (name?: string) => { set_tag(null); go({ content: "", ...(name && { at: name }) }); };
  const turn = (name: string) => set_off((was) => { const now = new Set(was); if (!now.delete(name)) now.add(name); return now; });
  const as_hit = (i: Held): Hit => ({ id: i.id, name: i.title, ...KINDS[i.kind], parent: sites[i.site]!.name });
  const find = (said: string) => items.filter((i) => says(i, said));
  useHostFind((said) => said.trim() ? find(said.trim()).slice(0, 6).map((i) => ({ id: i.id, label: i.title, icon: KINDS[i.kind].icon, detail: `${KINDS[i.kind].one} in ${sites[i.site]!.title}` })) : [], set_words, pick);

  // ── The map ──

  const nodes = useMemo((): (ItemNode | RingNode)[] => [
    ...sites.flatMap((s, n): RingNode[] => { const { x, y, r } = placed.rings[n]!; return site >= 0 && site !== n ? [] : [{ id: `:${s.name}`, type: "ring", position: { x: x - r, y: y - r }, width: 2 * r, height: 2 * r, zIndex: -1, draggable: false, selectable: false, focusable: false, data: { title: s.title, look: lit ? "quiet" : "" } }]; }),
    ...shown.map((item): ItemNode => { const { x, y } = placed.spots.get(item.id)!; return { id: item.id, type: "item", position: { x: x - SIZE / 2, y: y - SIZE / 2 }, width: SIZE, height: SIZE, draggable: false, ariaLabel: `${KINDS[item.kind].one}: ${item.title}`, data: { item, look: item.id === picked ? "picked" : !lit ? "" : lit.has(item.id) ? "lit" : "quiet" } }; }),
  ], [sites, site, shown, placed, lit, picked]);
  const edges = useMemo((): Edge[] => drawn.map((l, n) => {
    const on = lit && (typed || tag ? lit.has(l.from) && lit.has(l.to) : l.from === picked || l.to === picked);
    return { id: `${n}`, source: l.from, target: l.to, type: "straight", focusable: false, className: `rd-tie ${l.relation} ${on ? "lit" : lit ? "quiet" : ""}` };
  }), [drawn, lit, picked, typed, tag]);

  const fit = useCallback((duration = 300) => void flow.fitView({ padding: { top: "16px", right: "56px", bottom: "60px", left: "16px" }, maxZoom: 1.15, duration: matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : duration }), [flow]);
  // The one picked is brought near, whoever picked it; with none, all there is
  useEffect(() => {
    if (listed) return;
    const wait = setTimeout(() => {
      const spot = picked && placed.spots.get(picked);
      if (spot) void flow.setCenter(spot.x, spot.y, { zoom: Math.max(.8, flow.getZoom()), duration: matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : 300 }); else if (!picked) fit();
    }, 50);
    return () => clearTimeout(wait);
  }, [picked, site, listed, placed, flow, fit]);

  useEffect(() => {
    const press = (e: KeyboardEvent) => {
      if (e.key !== "Escape" || (e.target as Element).matches?.("input, textarea, dialog *")) return;
      if (tag) set_tag(null); else if (picked) pick(null); else from.run();
    };
    addEventListener("keydown", press);
    return () => removeEventListener("keydown", press);
  });

  const row = (title: string, count: number, name?: string) => <li key={name ?? ""}><button type="button" aria-current={(name ?? null) === (site < 0 ? null : at) ? "true" : undefined} onClick={() => choose(name)}><span>{title}</span><small>{count}</small></button></li>;
  const item = picked ? by.get(picked)! : null;
  return <div className="rd">
    <div className="rd-main">
      <nav className="rd-outline rd-narrow" aria-label="What is shown">
        <section aria-label="Sites"><h3>Sites</h3><ul>{row("All sites", items.length)}{sites.map((s, n) => row(s.title, items.filter((i) => i.site === n).length, s.name))}</ul></section>
        <div className="rd-contents">
          {tags.length > 0 && <section aria-label="Tags"><h3>Tags</h3><ul className="rd-items">{tags.map(([name, count]) => <li key={name}><button type="button" aria-pressed={same(tag, name)} onClick={() => set_tag(same(tag, name) ? null : name)}><span>{name}</span><small>{count}</small></button></li>)}</ul></section>}
        </div>
      </nav>
      <main>
        <Bar trail={[from, site < 0 ? { label: "All content", run: () => pick(null) } : { label: "All content", run: () => choose() }, ...(site < 0 ? [] : [{ label: sites[site]!.title, run: () => pick(null) }])]}
          tabs={[{ id: "map", label: "Map", title: "What links to, shows or holds what", pressed: !listed, run: () => set_listed(false) }, { id: "list", label: "List", title: "The same, one by one", pressed: listed, run: () => set_listed(true) }]}
          tools={[]} find={{ what: "page or medium", words, hits: typed ? hits.map(as_hit) : [], name: (name) => sites.find((s) => s.name === name)!.title, onWords: set_words, onPick: pick }} />
        <div className={`rd-canvas${far ? " far" : ""}`}>
          {listed ? <List items={hits} sites={sites} picked={picked} onPick={pick} />
            : <ReactFlow nodes={nodes} edges={edges} nodeTypes={NODES} minZoom={.08} maxZoom={2.5} nodesConnectable={false} nodesDraggable={false} deleteKeyCode={null} onlyRenderVisibleElements
              zoomOnDoubleClick={false} proOptions={{ hideAttribution: true }} onNodeClick={(_, n) => { if (n.type === "item") pick(n.id === picked ? null : n.id); else pick(null); }} onPaneClick={() => { if (picked) pick(null); }} />}
          {!listed && <div className="rd-zoom">
            <button type="button" className="rd-tool" onClick={() => void flow.zoomIn()} aria-label="Zoom in"><Glyph icon="add" /></button>
            <button type="button" className="rd-tool" onClick={() => void flow.zoomOut()} aria-label="Zoom out"><svg className="rd-icon" viewBox="0 0 24 24" aria-hidden><path d="M5 12h14" /></svg></button>
            <button type="button" className="rd-tool" onClick={() => fit()} aria-label="Show it all"><Glyph icon="expand" /></button>
          </div>}
          <ul className="rd-legend" aria-label="Kinds and lines shown">
            {kinds.map(({ kind, count }) => <li key={kind}><button type="button" aria-pressed={!off.has(kind)} onClick={() => turn(kind)} title={`${off.has(kind) ? "Show" : "Hide"} ${KINDS[kind].many.toLowerCase()}`}><i style={inked(KINDS[kind].ink)} />{KINDS[kind].many} <small>{count}</small></button></li>)}
            {!listed && relations.map((r) => <li key={r.name}><button type="button" aria-pressed={!off.has(r.name)} onClick={() => turn(r.name)} title={`${off.has(r.name) ? "Show" : "Hide"} the lines`}><svg viewBox="0 0 24 6" width="22" height="6" aria-hidden><path className={`rd-tie-mark ${r.name}`} d="M0 3h24" /></svg>{r.out}</button></li>)}
          </ul>
        </div>
      </main>
      {item && <About contents={contents} item={item} by={by} tag={tag} onPick={pick} onTag={(t) => set_tag(same(tag, t) ? null : t)} />}
    </div>
  </div>;
}

/** What is shown, one by one: pictures as themselves, the rest by what they say. */
function List({ items, sites, picked, onPick }: { items: readonly Held[]; sites: Contents["sites"]; picked: string | null; onPick: (id: string) => void }) {
  if (!items.length) return <p className="rd-lost-pages" role="status">Nothing here is like that</p>;
  return <ul className="rd-list">{items.map((i) => <li key={i.id}><button type="button" style={inked(KINDS[i.kind].ink)} aria-current={i.id === picked ? "true" : undefined} onClick={() => onPick(i.id)}>
    {i.kind === "image" && web(i.url) && <img src={i.url} alt="" loading="lazy" />}
    <b><Glyph icon={KINDS[i.kind].icon} />{i.title}</b>{i.text && <span>{i.text}</span>}<small>{[KINDS[i.kind].one, sites[i.site]!.title, i.date].filter(Boolean).join(" · ")}</small></button></li>)}</ul>;
}

/** What is known of the one picked, and everything it goes with. */
function About({ contents: { sites, lines, relations }, item, by, tag, onPick, onTag }: { contents: Contents; item: Held; by: Map<string, Held>; tag: string | null; onPick: (id: string | null) => void; onTag: (tag: string) => void }) {
  const kind = KINDS[item.kind];
  const page = [item.page, item.url].find(web);
  const others = (ids: string[], name: string) => ids.length > 0 && <Block key={name} name={name} count={ids.length}><ul className="mnd-rows">{ids.map((id) => { const o = by.get(id)!;
    return <li key={id}><button type="button" style={inked(KINDS[o.kind].ink)} onClick={() => onPick(id)}><Glyph icon={KINDS[o.kind].icon} /><span><b>{o.title}</b>{o.site !== item.site && <small>in {sites[o.site]!.title}</small>}</span></button></li>; })}</ul></Block>;
  return <aside className="rd-panel mnd-side" style={inked(kind.ink)} aria-label={item.title} key={item.id}>
    <header className="mnd-side-head"><Glyph icon={kind.icon} />
      <div><h2>{item.title}</h2><span className="rd-mark">{[kind.one, sites[item.site]!.title, item.date].filter(Boolean).join(" · ")}</span></div>
      <button type="button" className="rd-tool" onClick={() => onPick(null)} aria-label="Close" title="Close (Esc)"><Glyph icon="remove" /></button>
    </header>
    {web(item.url) && item.kind === "image" && <img className="rd-look" src={item.url} alt={item.title} />}
    {web(item.url) && item.kind === "video" && <video className="rd-look" src={item.url} controls preload="metadata" />}
    {web(item.url) && item.kind === "audio" && <audio className="rd-look" src={item.url} controls preload="metadata" />}
    {item.tags.length > 0 && <ul className="rd-chips">{item.tags.map((t) => <li key={t}><button type="button" aria-pressed={same(t, tag)} onClick={() => onTag(t)}>{t}</button></li>)}</ul>}
    {item.text && <p className="rd-said">{item.text}</p>}
    {page && <div className="rd-acts"><a href={page} target="_top" rel="noopener"><Glyph icon="to_right" />{item.page ? "Open its page" : "Open"}</a></div>}
    {relations.flatMap((r) => [
      others(lines.filter((l) => l.relation === r.name && l.from === item.id).map((l) => l.to), r.out),
      others(lines.filter((l) => l.relation === r.name && l.to === item.id).map((l) => l.from), r.back)])}
  </aside>;
}
